import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { checkSourceStyle, validateSourceStyle } from '../tools/source-style.mjs';

const header = (name = 'calculate') => `// Function:     ${name}\n// Date:         2026-12-29\n// Return Value: number\n// Comments:     Calculate the result.\n`;
const source = header() + 'function calculate()\n{\n\treturn 1;\n}\n';
const errors = (text) => checkSourceStyle(text, 'fixture.js').errors;

test('style accepts a complete declaration', () => assert.deepEqual(errors(source), []));
test('style rejects missing headers', () => assert.match(errors(source.slice(header().length)).join('\n'), /header for calculate/));
test('style rejects mismatched function name', () => assert.match(errors(source.replace('Function:     calculate', 'Function:     other')).join('\n'), /header for calculate/));
for (const field of ['Date', 'Return Value', 'Comments'])
{
	test(`style requires ${field}`, () => assert.match(errors(source.replace(new RegExp(`^// ${field}:.*\\n`, 'm'), '')).join('\n'), /incomplete/));
}
test('style requires declaration brace on a new line', () => assert.match(errors(source.replace('()\n{', '() {')).join('\n'), /opening brace/));
test('style rejects space-indented code', () => assert.match(errors(source.replace('\treturn', '    return')).join('\n'), /use tabs/));
test('style covers class methods', () => assert.match(errors('class Example\n{\n\tcalculate()\n\t{\n\t\treturn 1;\n\t}\n}\n').join('\n'), /header for calculate/));
test('style covers module-level arrow helpers', () => assert.match(errors('const calculate = () => 1;\n').join('\n'), /header for calculate/));
test('style ignores function-like literal markup and comments', () => assert.deepEqual(errors('const html = `function fake() { }`;\n// function fake() {}\n'), []));
test('repository satisfies source style gate', () => {
	const result = validateSourceStyle(fileURLToPath(new URL('../', import.meta.url)));
	assert.ok(result.modules > 0);
	assert.ok(result.declarations > 0);
});
