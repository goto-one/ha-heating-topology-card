import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

// Dependency-free lexical checker for this repository's JS conventions.
// This is not a general ECMAScript parser. It handles nested template
// expressions, quoted strings, comments and regex literals; nonliteral keys
// fail closed. Every template fragment is either translated or explicitly
// reviewed as structural syntax. Never put user names into the catalogue.
const oRegexPrefixes = new Set(['', '(', '[', '{', ',', ':', ';', '=', '=>', '?', '!', '&', '|', 'return']);
const rIdentifier = /^[A-Za-z_$][\w$]*/;
const rRegex = /^\/(?:\\[^\n]|\[(?:\\[^\n]|[^\\\]\n])*\]|[^/\\[\n])+\/[A-Za-z]*/;

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     scanSourceTokens
// Return Value: object
// Comments:     Lex source and record code tokens and static template parts.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function scanSourceTokens(sSource, sFile = 'source.js')
{
	let iPosition = 0, iLine = 1;
	const aTokens = [], aParts = [];
	const fnError = sMessage => { throw Error(`${sFile}:${iLine}: ${sMessage}`); };
	const fnAdvance = iEnd => { iLine += (sSource.slice(iPosition, iEnd).match(/\n/g) || []).length; iPosition = iEnd; };
	const fnEscape = () =>
	{
		fnAdvance(iPosition + 1);
		const sChar = sSource[iPosition];
		if (sChar === undefined) fnError('unterminated escape');
		fnAdvance(iPosition + 1);
		if (sChar === '\n') return '';
		if (sChar === 'x' || sChar === 'u')
		{
			const iLength = sChar === 'x' ? 2 : 4;
			const sHex = sSource.slice(iPosition, iPosition + iLength);
			if (sHex.length !== iLength || !/^[0-9a-f]+$/i.test(sHex)) fnError('unsupported escape');
			fnAdvance(iPosition + iLength);
			return String.fromCharCode(parseInt(sHex, 16));
		}
		return ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0' })[sChar] ?? sChar;
	};
	const fnScan = (bInterpolation = false) =>
	{
		let iDepth = 0, sPrevious = '';
		while (iPosition < sSource.length)
		{
			const sChar = sSource[iPosition], iStartLine = iLine;
			if (/\s/.test(sChar)) { fnAdvance(iPosition + 1); continue; }
			if (sSource.startsWith('//', iPosition))
			{
				const iEnd = sSource.indexOf('\n', iPosition); fnAdvance(iEnd < 0 ? sSource.length : iEnd); continue;
			}
			if (sSource.startsWith('/*', iPosition))
			{
				const iEnd = sSource.indexOf('*/', iPosition + 2); if (iEnd < 0) fnError('unterminated comment'); fnAdvance(iEnd + 2); continue;
			}
			if (sChar === '`')
			{
				const bTranslate = sPrevious === 'htTemplate';
				aTokens.push({ kind: 'template', value: '`', line: iLine }); fnAdvance(iPosition + 1);
				let sPart = '', iPartLine = iLine;
				while (iPosition < sSource.length && sSource[iPosition] !== '`')
				{
					if (sSource[iPosition] === '\\') sPart += fnEscape();
					else if (sSource.startsWith('${', iPosition))
					{
						if (bTranslate) aParts.push({ key: sPart, line: iPartLine });
						aTokens.push({ kind: 'punct', value: '{', line: iLine }); fnAdvance(iPosition + 2); fnScan(true); sPart = ''; iPartLine = iLine;
					}
					else { sPart += sSource[iPosition]; fnAdvance(iPosition + 1); }
				}
				if (iPosition >= sSource.length) fnError('unterminated template');
				if (bTranslate) aParts.push({ key: sPart, line: iPartLine });
				aTokens.push({ kind: 'template', value: '`', line: iLine }); fnAdvance(iPosition + 1); sPrevious = '`'; continue;
			}
			if (sChar === '"' || sChar === "'")
			{
				let sValue = ''; fnAdvance(iPosition + 1);
				while (iPosition < sSource.length && sSource[iPosition] !== sChar)
				{
					if (sSource[iPosition] === '\\') sValue += fnEscape();
					else { sValue += sSource[iPosition]; fnAdvance(iPosition + 1); }
				}
				if (iPosition >= sSource.length) fnError('unterminated string');
				fnAdvance(iPosition + 1); aTokens.push({ kind: 'string', value: sValue, line: iStartLine }); sPrevious = 'string'; continue;
			}
			if (sChar === '/' && oRegexPrefixes.has(sPrevious))
			{
				const aMatch = sSource.slice(iPosition).match(rRegex);
				if (aMatch) { fnAdvance(iPosition + aMatch[0].length); sPrevious = 'regex'; continue; }
			}
			const aIdentifier = sSource.slice(iPosition).match(rIdentifier);
			if (aIdentifier)
			{
				sPrevious = aIdentifier[0]; aTokens.push({ kind: 'identifier', value: sPrevious, line: iLine }); fnAdvance(iPosition + sPrevious.length); continue;
			}
			const sValue = sSource.startsWith('=>', iPosition) ? '=>' : sChar;
			aTokens.push({ kind: 'punct', value: sValue, line: iLine }); fnAdvance(iPosition + sValue.length);
			if (sChar === '{') iDepth++;
			else if (sChar === '}') { if (bInterpolation && iDepth === 0) return; iDepth--; }
			sPrevious = sValue;
		}
		if (bInterpolation) fnError('unterminated interpolation');
	};
	fnScan();
	return { tokens: aTokens, parts: aParts };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     collectTranslationKeys
// Date:         2026-12-29
// Return Value: object
// Comments:     Validate literal translation calls and return their source locations.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function collectTranslationKeys(sSource, sFile = 'source.js')
{
	const { tokens: aTokens, parts: aParts } = scanSourceTokens(sSource, sFile);
	const aKeys = [];
	for (let iIndex = 0; iIndex < aTokens.length; iIndex++)
	{
		const oToken = aTokens[iIndex];
		if (oToken.kind !== 'identifier' || !['htText', 'htMessage', 'htTemplate'].includes(oToken.value)) continue;
		const oNext = aTokens[iIndex + 1];
		if (oToken.value === 'htTemplate' && oNext?.value === '(') throw Error(`${sFile}:${oToken.line}: use htTemplate as a tagged template`);
		if (oToken.value === 'htTemplate' || oNext?.value !== '(') continue;
		const oKey = aTokens[iIndex + 2];
		if (oKey?.kind !== 'string' || aTokens[iIndex + 3]?.value !== ')') throw Error(`${sFile}:${oToken.line}: ${oToken.value} requires a literal key`);
		aKeys.push({ key: oKey.value, line: oToken.line });
	}
	return { keys: aKeys, parts: aParts };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     validateTranslations
// Return Value: object
// Comments:     Validate source coverage, all locale dictionaries, fragment
//               references, and reviewed non-translatable markup fragments.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function validateTranslations(oRoot, oMessages, oFragments, aStructural, aLanguages)
{
	const aErrors = [], oUsed = new Set(), oUsedStructural = new Set(), oMessageRefs = new Set();
	const oStructural = new Set(aStructural);
	const fnSource = sDirectory =>
	{
		for (const oEntry of readdirSync(sDirectory, { withFileTypes: true }))
		{
			const sPath = path.join(sDirectory, oEntry.name);
			if (oEntry.isDirectory()) { fnSource(sPath); continue; }
			if (!oEntry.name.endsWith('.js') || ['i18n.js', 'catalogues.js', 'generated.js'].includes(oEntry.name)) continue;
			const sFile = path.relative(oRoot, sPath).split(path.sep).join('/');
			const oFound = collectTranslationKeys(readFileSync(sPath, 'utf8'), sFile);
			for (const oKey of oFound.keys)
			{
				oUsed.add(oKey.key);
				if (!Object.hasOwn(oFragments, oKey.key)) aErrors.push(`${sFile}:${oKey.line}: missing translation key ${JSON.stringify(oKey.key)}`);
			}
			for (const oPart of oFound.parts)
			{
				if (Object.hasOwn(oFragments, oPart.key)) oUsed.add(oPart.key);
				else if (oStructural.has(oPart.key)) oUsedStructural.add(oPart.key);
				else aErrors.push(`${sFile}:${oPart.line}: unclassified template fragment ${JSON.stringify(oPart.key)}`);
			}
		}
	};
	fnSource(path.join(oRoot, 'src'));
	for (const [sKey, aParts] of Object.entries(oFragments))
	{
		if (!oUsed.has(sKey)) aErrors.push(`Unused translation key: ${JSON.stringify(sKey)}`);
		if (oStructural.has(sKey)) aErrors.push(`Translation key also classified as markup: ${JSON.stringify(sKey)}`);
		if (!Array.isArray(aParts) || !aParts.length) { aErrors.push(`Invalid fragment: ${JSON.stringify(sKey)}`); continue; }
		for (const vPart of aParts)
		{
			if (typeof vPart === 'string') continue;
			if (!vPart || typeof vPart.message !== 'string' || !Object.hasOwn(oMessages, vPart.message)) aErrors.push(`Missing canonical message for ${JSON.stringify(sKey)}: ${JSON.stringify(vPart)}`);
			else oMessageRefs.add(vPart.message);
		}
	}
	for (const [sMessage, oValues] of Object.entries(oMessages))
	{
		if (!oMessageRefs.has(sMessage)) aErrors.push(`Unused canonical message: ${sMessage}`);
		for (const sLanguage of aLanguages)
		{
			if (typeof oValues?.[sLanguage] !== 'string' || !oValues[sLanguage].trim()) aErrors.push(`${sLanguage}: missing/empty translation for ${JSON.stringify(sMessage)}`);
			else if (/[<>"\r\n]/.test(oValues[sLanguage])) aErrors.push(`${sLanguage}: markup or unsafe quote in ${JSON.stringify(sMessage)}`);
		}
		for (const sLanguage of Object.keys(oValues || {})) if (!aLanguages.includes(sLanguage)) aErrors.push(`Unsupported language ${sLanguage}: ${sMessage}`);
	}
	for (const sPart of oStructural) if (!oUsedStructural.has(sPart)) aErrors.push(`Unused structural fragment: ${JSON.stringify(sPart)}`);
	if (aErrors.length) throw Error(`Translation coverage failed:\n${aErrors.join('\n')}`);
	return { keys: oUsed.size, messages: oMessageRefs.size, structural: oUsedStructural.size };
}
