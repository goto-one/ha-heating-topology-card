import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanSourceTokens } from './translation-keys.mjs';

// Dependency-free structural style gate. The source scanner skips comments and
// literal markup. JavaScript syntax/behavior remain the responsibility of Node
// and the regression suite. Short inline callbacks need no separate header.
const oGenerated = new Set(['localization/catalogues.js', 'styles/generated.js']);
const oControlNames = new Set(['if', 'while', 'for', 'switch', 'catch', 'with', 'function']);

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     checkSourceStyle
// Date:         2026-12-29
// Return Value: object
// Comments:     Check function headers, declaration braces, and code indentation.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function checkSourceStyle(sSource, sFile = 'source.js')
{
	const aLines = sSource.split('\n');
	const { tokens: aTokens } = scanSourceTokens(sSource, sFile);
	const aErrors = [];
	const oDeclarations = new Set();
	const oCodeLines = new Set(aTokens.map(oToken => oToken.line));
	const fnToken = (iIndex, sValue) => aTokens[iIndex]?.kind === 'punct' && aTokens[iIndex].value === sValue;
	const fnClosing = (iIndex, sOpen, sClose) =>
	{
		let iDepth = 0;
		for (let iScan = iIndex; iScan < aTokens.length; iScan++)
		{
			if (fnToken(iScan, sOpen)) iDepth++;
			if (fnToken(iScan, sClose) && --iDepth === 0) return iScan;
		}
		return -1;
	};
	const fnError = (iLine, sMessage) => aErrors.push(`${sFile}:${iLine}: ${sMessage}`);
	const fnDeclaration = (sName, iLine, iClose = -1, iBrace = -1) =>
	{
		const sKey = `${iLine}:${sName}`;
		if (oDeclarations.has(sKey)) return;
		oDeclarations.add(sKey);
		const aHeader = [];
		for (let i = iLine - 2; i >= 0 && /^\s*\/\//.test(aLines[i]); i--) aHeader.unshift(aLines[i].trim());
		const iHeader = aHeader.findLastIndex(sLine => sLine.startsWith('// Function:'));
		const aFields = iHeader < 0 ? [] : aHeader.slice(iHeader);
		if (aFields[0]?.replace(/^\/\/ Function:\s*/, '') !== sName || !aFields.some(sLine => /^\/\/ Date:\s*\d{4}-\d{2}-\d{2}$/.test(sLine)) || !aFields.some(sLine => /^\/\/ Return Value:\s*\S/.test(sLine)) || !aFields.some(sLine => /^\/\/ Comments:\s*\S/.test(sLine)))
		{
			fnError(iLine, `missing or incomplete Function/Date/Return Value/Comments header for ${sName}`);
		}
		if (iBrace >= 0 && aTokens[iBrace].line <= aTokens[iClose].line)
		{
			fnError(aTokens[iBrace].line, `opening brace for ${sName} must be on its own line`);
		}
	};
	for (let iIndex = 0; iIndex < aTokens.length; iIndex++)
	{
		const oToken = aTokens[iIndex];
		if (oToken.kind !== 'identifier') continue;
		const sName = oToken.value;
		const sLine = aLines[oToken.line - 1];
		// Named function declarations; anonymous callbacks remain exempt.
		if (sName === 'function' && aTokens[iIndex + 1]?.kind === 'identifier' && fnToken(iIndex + 2, '('))
		{
			const iClose = fnClosing(iIndex + 2, '(', ')');
			if (iClose >= 0 && fnToken(iClose + 1, '{')) fnDeclaration(aTokens[iIndex + 1].value, oToken.line, iClose, iClose + 1);
			continue;
		}
		// Source-level methods, including class constructors/accessors and the
		// named accumulator methods. Exclude ordinary calls and control blocks.
		if (!oControlNames.has(sName) && fnToken(iIndex + 1, '(') && new RegExp(`^\\t*(?:(?:static|async|get|set) +)*${sName.replace(/[$]/g, '\\$')}\\s*\\(`).test(sLine))
		{
			const iClose = fnClosing(iIndex + 1, '(', ')');
			if (iClose >= 0 && fnToken(iClose + 1, '{')) fnDeclaration(sName, oToken.line, iClose, iClose + 1);
		}
		// Module-level named function-valued constants. A simple alias or a
		// data constant is not a new function declaration.
		if (sName === 'const' && /^(?:export )?const /.test(sLine) && aTokens[iIndex + 1]?.kind === 'identifier' && fnToken(iIndex + 2, '='))
		{
			let iArrow = -1;
			if (fnToken(iIndex + 3, '(')) iArrow = fnClosing(iIndex + 3, '(', ')') + 1;
			else if (aTokens[iIndex + 3]?.kind === 'identifier') iArrow = iIndex + 4;
			if (iArrow >= 0 && fnToken(iArrow, '=>')) fnDeclaration(aTokens[iIndex + 1].value, oToken.line, iArrow, fnToken(iArrow + 1, '{') ? iArrow + 1 : -1);
		}
	}
	for (const iLine of oCodeLines)
	{
		if (/^\t* +\S/.test(aLines[iLine - 1])) fnError(iLine, 'use tabs for leading code indentation');
	}
	return { declarations: oDeclarations.size, errors: aErrors };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     validateSourceStyle
// Date:         2026-12-29
// Return Value: object
// Comments:     Enforce the structural style contract for all hand-written modules.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function validateSourceStyle(sRoot)
{
	const sSourceRoot = path.join(sRoot, 'src');
	let iModules = 0;
	let iDeclarations = 0;
	const aErrors = [];
	for (const sEntry of readdirSync(sSourceRoot, { recursive: true }))
	{
		const sRelative = sEntry.split(path.sep).join('/');
		if (!sRelative.endsWith('.js') || oGenerated.has(sRelative)) continue;
		const oResult = checkSourceStyle(readFileSync(path.join(sSourceRoot, sEntry), 'utf8'), `src/${sRelative}`);
		iModules++;
		iDeclarations += oResult.declarations;
		aErrors.push(...oResult.errors);
	}
	if (aErrors.length) throw Error(`Source style validation failed:\n${aErrors.join('\n')}`);
	return { modules: iModules, declarations: iDeclarations };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
{
	const oResult = validateSourceStyle(fileURLToPath(new URL('../', import.meta.url)));
	console.log(`Source style: ${oResult.declarations} documented declarations in ${oResult.modules} hand-written modules`);
}
