
const copyright = `/**
 * x mega menu - repsonsive mega menu
 *
 * Copyright (C) 2017 4xmen team <a1gard@4xmen.ir>
 *
 * LICENSE: This program is free software; you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by the Free
 * Software Foundation; either version 3 of the License, or (at your option) any
 * later version.  This program is distributed in the hope that it will be
 * useful, but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU General
 * Public License for more details.  You should have received a copy of the GNU
 * General Public License along with this program.
 * If not, see <http://opensource.org/licenses/gpl-license.php>.
 *
 * @package    x-mega-menu
 * @author     4xmen team  <www.4xmen.ir>
 * @author     A1Gard <a1gard@4xmen.ir>
 * @link       https://github.com/4xmen/x-mega-menu
 */
`;

const fs = require('node:fs/promises');
const sass = require('sass');
const { exec } = require('node:child_process');
const { promisify } = require('node:util');

const execPromise = promisify(exec);

function commenting(lines, from, to) {
    for (let i = from; i < to; i++) {
        lines[i] = '//' + lines[i];
    }
    return lines;
}

function uncommenting(lines, from, to) {
    for (let i = from; i < to; i++) {
        if (lines[i].startsWith('//')) {
            lines[i] = lines[i].slice(2);
        }
    }
    return lines;
}

async function compileScss() {
    const result = await sass.compileAsync('src/x-mega-menu.scss');
    await fs.writeFile('dist/x-mega-menu.css', result.css);
}

async function theme(originalLines, frm1, end1, frm2, end2, name) {
    // Start each theme from the original variables to avoid carrying over changes.
    const lines = [...originalLines];

    commenting(lines, frm1, end1);
    uncommenting(lines, frm2, end2);

    await fs.writeFile('src/_variables.scss', lines.join('\n'));
    await compileScss();

    await fs.copyFile(
        'dist/x-mega-menu.css',
        `dist/theme/x-mega-menu-${name}.css`
    );

    await execPromise(
        `minify dist/theme/x-mega-menu-${name}.css > dist/theme/x-mega-menu-${name}.min.css`
    );
}

async function Compress() {
    await fs.mkdir('dist/theme', { recursive: true });
    const variablesPath = 'src/_variables.scss';
    const originalVariables = await fs.readFile(variablesPath, 'utf8');

    try {
        // Build JavaScript.
        let src = await fs.readFile('src/x-mega-menu.js', 'utf8');
        await fs.writeFile('dist/x-mega-menu.js', src);
        await execPromise('minify dist/x-mega-menu.js > dist/x-mega-menu.min.js');

        // Build themed CSS files.
        const originalLines = originalVariables.split('\n');

        await theme(originalLines, 0, 10, 10, 20, 'blue');
        await theme(originalLines, 10, 20, 20, 30, 'gray');
        await theme(originalLines, 20, 30, 30, 40, 'dark');

        // Restore the original variables before building the main CSS file.
        await fs.writeFile(variablesPath, originalVariables);
        await compileScss();
        await execPromise('minify dist/x-mega-menu.css > dist/x-mega-menu.min.css');

        src = await fs.readFile('dist/x-mega-menu.min.js', 'utf8');
        await fs.writeFile('dist/x-mega-menu.min.js', copyright + src);

        console.log('- build successfully...');
    } finally {
        // Restore the original file even if any build step fails.
        await fs.writeFile(variablesPath, originalVariables);
    }
}

Compress().catch((error) => {
    console.error('Build failed:', error);
    process.exitCode = 1;
});

