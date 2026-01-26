import { instructionNode, programNode, rootNode } from '@codama/nodes';
import { getFromRenderMap } from '@codama/renderers-core';
import { visit } from '@codama/visitors-core';
import { expect, test } from 'vitest';

import { getRenderMapVisitor } from '../src';
import { renderMapContains } from './_setup';

test('it namespaces instruction files by program name', async () => {
    const node = rootNode(
        programNode({
            instructions: [instructionNode({ name: 'initialize' })],
            name: 'alpha',
            publicKey: '1111',
        }),
        [
            programNode({
                instructions: [instructionNode({ name: 'initialize' })],
                name: 'beta',
                publicKey: '2222',
            }),
        ],
    );

    const renderMap = visit(node, getRenderMapVisitor());

    await renderMapContains(renderMap, 'instructions/alpha/initialize.ts', ['ALPHA_PROGRAM_PROGRAM_ADDRESS']);
    await renderMapContains(renderMap, 'instructions/beta/initialize.ts', ['BETA_PROGRAM_PROGRAM_ADDRESS']);

    const indexContent = getFromRenderMap(renderMap, 'instructions/index.ts').content;
    const alphaExports = indexContent.match(/export \* from '\.\/alpha\/initialize';/g) ?? [];
    const betaExports = indexContent.match(/export \* from '\.\/beta\/initialize';/g) ?? [];
    expect(alphaExports).toHaveLength(1);
    expect(betaExports).toHaveLength(1);
});
