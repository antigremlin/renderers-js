import { instructionNode, programNode, rootNode } from '@codama/nodes';
import { getFromRenderMap } from '@codama/renderers-core';
import { visit } from '@codama/visitors-core';
import { expect, test } from 'vitest';

import { getRenderMapVisitor } from '../src';
import { renderMapContains } from './_setup';

test('it overwrites instruction files when programs share instruction names', async () => {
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

    await renderMapContains(renderMap, 'instructions/initialize.ts', ['export function getInitializeInstruction']);

    const instructionContent = getFromRenderMap(renderMap, 'instructions/initialize.ts').content;
    const hasAlpha = instructionContent.includes('ALPHA_PROGRAM_PROGRAM_ADDRESS');
    const hasBeta = instructionContent.includes('BETA_PROGRAM_PROGRAM_ADDRESS');
    expect(hasAlpha || hasBeta).toBe(true);
    expect(hasAlpha && hasBeta).toBe(false);

    const indexContent = getFromRenderMap(renderMap, 'instructions/index.ts').content;
    const exportMatches = indexContent.match(/export \* from '\.\/initialize';/g) ?? [];
    expect(exportMatches).toHaveLength(2);
});
