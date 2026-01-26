import { camelCase } from '@codama/nodes';

import { Fragment, getExportAllFragment, mergeFragments } from '../utils';

export function getIndexPageFragment(
    items: { name: string }[],
    emitNodeEsmSpecifiers = false,
): Fragment | undefined {
    if (items.length === 0) return;

    const names = items
        .map(item => camelCase(item.name))
        .sort((a, b) => a.localeCompare(b))
        .map(name => getExportAllFragment(`./${name}`, emitNodeEsmSpecifiers));

    return mergeFragments(names, cs => cs.join('\n'));
}

export function getIndexPageFragmentFromPaths(
    paths: string[],
    emitNodeEsmSpecifiers = false,
): Fragment | undefined {
    if (paths.length === 0) return;

    const exports = paths
        .slice()
        .sort((a, b) => a.localeCompare(b))
        .map(path => getExportAllFragment(`./${path}`, emitNodeEsmSpecifiers));

    return mergeFragments(exports, cs => cs.join('\n'));
}
