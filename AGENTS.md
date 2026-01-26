## Repository Overview

This is `@codama/renderers-js`, the JavaScript/TypeScript code generator for Codama IDL. It transforms Solana program IDL definitions into type-safe JavaScript/TypeScript client libraries compatible with `@solana/kit`.

## Commands

### Development
```bash
pnpm dev                  # Run vitest in watch mode (node environment)
pnpm build                # Clean dist/, build with tsup, generate TypeScript declarations
pnpm lint                 # Run eslint and prettier checks
pnpm lint:fix             # Auto-fix eslint and prettier issues
```

### Testing
```bash
pnpm test                 # Run all tests (types, treeshakability, unit, e2e, exports)
pnpm test:unit            # Run unit tests across all platforms (node, browser, react-native)
pnpm test:e2e             # Run end-to-end tests with real Solana programs
pnpm test:types           # Type-check with tsc --noEmit
pnpm test:treeshakability # Verify tree-shaking with agadoo
pnpm test:exports         # Test CommonJS and ESM exports

# Run tests for a specific platform
pnpm vitest --project node          # Node.js environment
pnpm vitest --project browser       # Browser environment (happy-dom)
pnpm vitest --project react-native  # React Native environment

# Run a single test file
pnpm vitest src/test/accountsPage.test.ts
```

### Publishing
```bash
pnpm prepare              # Pre-publish build hook
pnpm publish-package      # Build and publish with changesets
```

## Architecture

### Code Generation Pipeline

The renderer follows a visitor-based architecture that transforms Codama IDL nodes into JavaScript code:

```
Codama IDL → Visitor Traversal → Fragment Generation → RenderMap → Formatted Output
```

**Key Flow:**
1. `renderVisitor(path, options)` - Entry point that orchestrates the process
2. `getRenderMapVisitor()` - Traverses the IDL AST and generates code fragments
3. `getTypeManifestVisitor()` - Creates type metadata for encoders/decoders
4. Fragment pages are generated for each node type (accounts, instructions, types, PDAs, programs)
5. Fragments are merged into a `RenderMap<Fragment>` (path → code mapping)
6. Code is formatted with Prettier (optional)
7. `package.json` is synced with dependencies (optional)
8. Files are written to disk

### Core Visitors (`src/visitors/`)

- **`renderVisitor.ts`** - Top-level orchestrator: deletes old output, generates code, formats, syncs package.json, writes files
- **`getRenderMapVisitor.ts`** - Main visitor that walks the IDL tree and delegates to fragment generators
- **`getTypeManifestVisitor.ts`** - Generates type manifests (strict/loose types, encoders/decoders, discriminated unions)

### Fragment System (`src/fragments/`)

Fragments are the code generation units. Each fragment contains:
- TypeScript template string content
- Import tracking (`ImportMap`)
- Metadata for composition

**Major Page Generators:**
- `*Page.ts` files generate complete pages for accounts, instructions, types, PDAs, programs, errors
- Pages are composed by merging fragments with proper import headers
- `getIndexPageFragment()` and `getRootIndexPageFragment()` generate barrel files

**Fragment Helpers:**
- `instruction*.ts` - Instruction builder functions, parse functions, byte deltas
- `account*.ts` - Account types, fetch functions, size calculations
- `type*.ts` - Type codecs (encoders/decoders), discriminated unions
- `pda*.ts` - PDA finding functions with typed seeds

### Utilities (`src/utils/`)

- **`fragment.ts`** - Fragment creation, composition, merging
- **`importMap.ts`** - Tracks and generates import statements
- **`typeManifest.ts`** - Type metadata structure for encoding/decoding
- **`nameTransformers.ts`** - Name transformation API (50+ transformer keys)
- **`options.ts`** - Configuration types and defaults
- **`customData.ts`** - Custom account/instruction data handling
- **`linkOverrides.ts`** - Import path overrides for generated nodes
- **`packageJson.ts`** - Dependency detection and package.json synchronization
- **`formatCode.ts`** - Prettier integration

### Multi-Platform Build (`tsup.config.ts`)

The package builds 5 different platform/format combinations:
- Node.js: CommonJS (`.node.cjs`) and ESM (`.node.mjs`)
- Browser: CommonJS (`.browser.cjs`) and ESM (`.browser.mjs`)
- React Native: ESM (`.react-native.mjs`)

Build-time flags differentiate code paths:
- `__NODEJS__`, `__BROWSER__`, `__REACTNATIVE__` - Platform detection
- `__ESM__` - Module format
- `__TEST__` - Test environment
- `__VERSION__` - Package version

### Testing Strategy

**Unit Tests (`test/*.test.ts`):**
- Test individual fragment generators and utilities
- Use `renderMapContains()` and `codeContains()` helpers for flexible code matching
- Prettier-based normalization for whitespace-agnostic comparisons
- Test across three platforms (node, browser, react-native) via vitest projects

**Test Helpers (`test/_setup.ts`):**
```typescript
renderMapContains(renderMap, 'accounts/counter.ts', 'export function fetchCounter')
codeContains(code, ['import {', 'from "@solana/kit"'])
codeContainsImports(code, { '@solana/kit': ['Address', 'address'] })
```

**E2E Tests (`test/e2e/`):**
- Tests against real Solana programs (Anchor, Token, Memo, System)
- `test.sh` starts a test validator and runs full generation → build → test cycle
- Validates generated code works with actual Solana programs

## Key Patterns

### 1. Visitor Pattern with RenderMap

Visitors traverse the Codama IDL tree and accumulate code in a `RenderMap`:

```typescript
return pipe(
    staticVisitor(() => createRenderMap<Fragment>()),
    v => extendVisitor(v, {
        visitAccount(node) {
            return createRenderMap('accounts/counter.ts', fragment);
        },
        visitInstruction(node) {
            return createRenderMap('instructions/increment.ts', fragment);
        },
    }),
    v => recordNodeStackVisitor(v, stack),
    v => recordLinkablesOnFirstVisitVisitor(v, linkables),
);
```

### 2. Fragment Composition

Fragments track imports and are merged into complete pages:

```typescript
const fragment = fragmentFromTemplate(
    'export function fetchAccount() { ... }',
    fragments.imports().add('@solana/kit', ['Address']),
);

const page = getPageFragment(fragment, renderScope); // Adds import headers
```

### 3. Name Transformers

Customize generated names via `nameTransformers` option:

```typescript
renderVisitor(path, {
    nameTransformers: {
        accountFetchFunction: (name) => `get${pascalCase(name)}`,
        instructionAsyncFunction: (name) => `${camelCase(name)}Async`,
    }
})
```

### 4. Custom Data Handling

Override specific account/instruction implementations:

```typescript
renderVisitor(path, {
    customAccountData: ['counter'], // Don't generate CounterAccountData
    linkOverrides: {
        accounts: { counter: 'hooked' } // Import from hooked/counter.ts
    }
})
```

### 5. Node ESM Specifiers

Enable `.js` extensions for Node.js ESM:

```typescript
renderVisitor(path, {
    emitNodeEsmSpecifiers: true  // Adds .js to relative imports
})
```

This transforms:
- `import { foo } from '../types'` → `import { foo } from '../types.js'`
- `import { foo } from '../types/index'` → `import { foo } from '../types/index.js'`

## Configuration Options

The `renderVisitor` accepts extensive configuration via `RenderOptions`:

**Core Options:**
- `deleteFolderBeforeRendering` (default: `true`) - Clean output directory first
- `formatCode` (default: `true`) - Format with Prettier
- `prettierOptions` - Prettier configuration object

**Code Generation:**
- `asyncResolvers` - List of async resolver function names
- `customAccountData` - Accounts with manual data implementations
- `customInstructionData` - Instructions with manual data implementations
- `internalNodes` - Nodes to generate but not export in index files
- `renderParentInstructions` (default: `false`) - Render parent instructions in nested hierarchies
- `nonScalarEnums` - Enum variants to treat as discriminated unions

**Import Customization:**
- `linkOverrides` - Override import paths (e.g., `{ accounts: { counter: 'hooked' } }`)
- `dependencyMap` - Map import aliases to package names
- `useGranularImports` (default: `false`) - Use `@solana/addresses` vs `@solana/kit`
- `emitNodeEsmSpecifiers` (default: `false`) - Add `.js` extensions for Node ESM

**Naming:**
- `nameTransformers` - Override generated names (50+ transformation points)

**Dependencies:**
- `dependencyVersions` - Override external package versions
- `syncPackageJson` (default: `false`) - Auto-update package.json
- `packageFolder` - Path to package.json for syncing

## File Organization

**Generated Code Structure:**
```
<outputPath>/
├── accounts/          # Account types, fetch functions, size helpers
├── instructions/      # Instruction builders, parse functions
├── types/             # Type definitions, codecs (encoders/decoders)
├── pdas/              # PDA finding functions
├── programs/          # Program constants, errors, enums
├── shared/            # Shared utilities
└── index.ts           # Root barrel export
```

Each directory has its own `index.ts` barrel file for exports.

## Important Notes

### Working with Fragments

- Fragments are immutable - operations return new instances
- Always use `fragmentFromTemplate()` or `mergeFragments()` helpers
- Import tracking is automatic when using fragment APIs
- Use `getPageFragment()` to add import headers before writing

### Testing Generated Code

- Use `renderMapContains()` for flexible code assertions
- Prettier normalization handles whitespace differences
- Test across all three platforms when adding platform-specific code
- E2E tests validate real-world usage - run them before major changes

### Multi-Platform Considerations

- Use build-time flags (`__NODEJS__`, `__BROWSER__`, etc.) for platform-specific code
- Browser/React Native don't have filesystem access - operations throw helpful errors
- Test in all three environments when modifying platform-specific code

### Node ESM Support

- `emitNodeEsmSpecifiers` adds `.js` extensions for Node ESM compatibility
- Required when generated code will use `"type": "module"` in package.json
- Handles both file imports (`../types.js`) and barrel imports (`../types/index.js`)

### Type Manifests

- Generated by `getTypeManifestVisitor` for encoding/decoding
- Contains strict types, loose types, encoder/decoder functions
- Used throughout fragment generation for type-safe serialization
- Handles discriminated unions, enums, nested types
