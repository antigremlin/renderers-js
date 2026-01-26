import { describe, expect, test } from 'vitest';

import { addFragmentImports, fragment, getExportAllFragment, use } from '../../src/utils';

describe('use', () => {
    test('it creates a fragment with an import of the same name', () => {
        expect(use('address', '@solana/addresses')).toStrictEqual(
            addFragmentImports(fragment`address`, '@solana/addresses', ['address']),
        );
    });

    test('it creates a fragment with a type import', () => {
        expect(use('type Address', '@solana/addresses')).toStrictEqual(
            addFragmentImports(fragment`Address`, '@solana/addresses', ['type Address']),
        );
    });

    test('it creates a fragment with an alias', () => {
        expect(use('address as myAddress', '@solana/addresses')).toStrictEqual(
            addFragmentImports(fragment`myAddress`, '@solana/addresses', ['address as myAddress']),
        );
    });

    test('it creates a fragment with a type alias', () => {
        expect(use('type Address as MyAddress', '@solana/addresses')).toStrictEqual(
            addFragmentImports(fragment`MyAddress`, '@solana/addresses', ['type Address as MyAddress']),
        );
    });
});

describe('getExportAllFragment', () => {
    test('it rewrites module specifiers for Node ESM when enabled', () => {
        expect(getExportAllFragment('./foo', true)).toStrictEqual(fragment`export * from './foo.js';`);
        expect(getExportAllFragment('../types', true)).toStrictEqual(fragment`export * from '../types/index.js';`);
    });

    test('it keeps module specifiers unchanged by default', () => {
        expect(getExportAllFragment('./foo')).toStrictEqual(fragment`export * from './foo';`);
    });
});
