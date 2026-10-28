# S3-01: deterministic local item search

Implements S3-01 from the 17 October 2026 frontend plan, using design 1.1 sections
4.5 and 5.3 and the local portions of T01, T03, T09, T15, T16 and T18. The supplied
documents define the scope; their later UI and API tasks remain separate.

## Selector contract

`frontend/src/features/inventory/lib/selectItemsBySearch.ts` exports
`selectItemsBySearch(items, query)`, also available from `@/features/inventory`.
It accepts readonly `ItemView` records and the existing `InventoryQuery` fields
`q` and `searchMode`. A complete parsed `InventoryQuery` can be passed directly;
only its search fields are used. The caller supplies normalized typed query state
(for example, from `parseInventoryQuery`), which already handles invalid modes.

The selector is synchronous and pure. It returns matching original item objects
in input order, each at most once for the distinct-item source collection. All
nicknames and locations remain intact. A blank query returns the original complete
array. No input is mutated and no result cache or mutable search state is kept.
Call it with current demo items on each derivation so edits and deletes are reflected.

```ts
import { selectItemsBySearch } from "@/features/inventory";

const matchingItems = selectItemsBySearch(items, {
  q: "  power dri  ",
  searchMode: "nickname",
});
```

## Demo matching assumptions

| Mode       | Searched values                                               |
| ---------- | ------------------------------------------------------------- |
| `all`      | Name OR any nickname OR barcode OR serial number               |
| `name`     | Name only                                                     |
| `nickname` | Each nickname independently; any match includes the item |
| `barcode`  | Barcode only                                                  |
| `serial`   | Serial number only                                            |

- Trim the query's leading/trailing whitespace. Empty or whitespace-only input
  matches the complete source in every mode, including locationless records.
- Use JavaScript `toLowerCase()` on the query and each searched value, followed
  by literal substring matching. This is independent of the browser locale.
  Accents remain significant; no accent folding or Unicode normalization occurs.
- Match the whole query within one field or one nickname. Internal whitespace
  and punctuation are significant. No tokenization, regular expressions,
  wildcards, fuzzy matching, ranking or cross-field concatenation is applied.
- Treat barcodes and serial numbers as text. Leading zeros are significant:
  `00123` does not match `123`. Because matching is by substring, `123` does
  match `00123`. Duplicate barcode matches remain separate items.
- Null barcodes/serial numbers and empty nickname arrays contribute no matches
  for a nonempty query. No stringified `null` or `undefined` is searched.
- “All fields” means the four searchable metadata categories above. It excludes
  item IDs, price, unit, photograph paths, warehouses, coordinates and quantities.
- Unknown warehouse references and missing locations do not affect search
  eligibility. Search retains all locations for later scoped filtering/details.
- Query text is already decoded by the URL parser. Search performs no additional
  URL decoding or numeric conversion; plus signs and percent sequences stay literal.

These are demo UI rules, not guarantees about backend matching. Design C20 remains
open for live behavior. Sprint 5 must use server results without filtering them
again using this demo algorithm.

## Handoff and verification

S3-02 owns controls and Router URL updates; S3-03 owns same-location predicates,
filter options and sorting. S3-04 composes this selector with current shared state,
location selectors and counts. Search does not sort or apply location filters.
S3-05 owns result screens, keyboard/Enter interactions and announcements. This
task adds no screen wiring, timer, request, persistence or runtime dependency.

`frontend/tests/inventory-search.test.ts` runs in the existing `npm test -w frontend`
command. It covers all five modes, field isolation, every nickname, serial matches
in general search, duplicate barcodes, leading zeros, blank/no-match/empty input,
nulls, locationless items, unknown references, literal special characters through
URL parsing, Unicode assumptions, full locations, immutable ordered results and
fresh derivation after local edits/deletes.

Validation commands from the repository root:

```sh
npm test -w frontend
npm run typecheck -w frontend
npm run build -w frontend
```

Verified on 26 October 2026: all 56 Node/SSR checks passed (including 12 new search
tests), and the production build with its TypeScript check passed. Vite reported
Zod comment-annotation and bundle-size warnings; neither prevented the build.

These checks prove local selector behavior. Browser control/Back/Forward checks,
300 ms live debounce, Enter request flushing, Axios parameter mapping/cancellation,
TanStack Query isolation and actual backend matching remain later task acceptance.
