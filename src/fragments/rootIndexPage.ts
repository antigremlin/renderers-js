import { AccountNode, DefinedTypeNode, InstructionNode, PdaNode, ProgramNode } from '@codama/nodes';

import { Fragment, fragment, getExportAllFragment, mergeFragments } from '../utils';

export function getRootIndexPageFragment(scope: {
    accountsToExport: AccountNode[];
    definedTypesToExport: DefinedTypeNode[];
    emitNodeEsmSpecifiers?: boolean;
    instructionsToExport: InstructionNode[];
    pdasToExport: PdaNode[];
    programsToExport: ProgramNode[];
}): Fragment {
    const hasAnythingToExport =
        scope.programsToExport.length > 0 ||
        scope.accountsToExport.length > 0 ||
        scope.instructionsToExport.length > 0 ||
        scope.definedTypesToExport.length > 0;

    if (!hasAnythingToExport) {
        return fragment`export default {};`;
    }

    const programsWithErrorsToExport = scope.programsToExport.filter(p => p.errors.length > 0);
    const emitNodeEsmSpecifiers = scope.emitNodeEsmSpecifiers ?? false;

    return mergeFragments(
        [
            scope.accountsToExport.length > 0 ? getExportAllFragment('./accounts', emitNodeEsmSpecifiers) : undefined,
            programsWithErrorsToExport.length > 0 ? getExportAllFragment('./errors', emitNodeEsmSpecifiers) : undefined,
            scope.instructionsToExport.length > 0
                ? getExportAllFragment('./instructions', emitNodeEsmSpecifiers)
                : undefined,
            scope.pdasToExport.length > 0 ? getExportAllFragment('./pdas', emitNodeEsmSpecifiers) : undefined,
            scope.programsToExport.length > 0 ? getExportAllFragment('./programs', emitNodeEsmSpecifiers) : undefined,
            scope.definedTypesToExport.length > 0 ? getExportAllFragment('./types', emitNodeEsmSpecifiers) : undefined,
        ],
        cs => cs.join('\n'),
    );
}
