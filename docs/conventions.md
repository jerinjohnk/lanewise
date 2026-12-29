# Conventions

Applies when writing code and when reviewing a diff.

## Where code lives

```
src/app/                 routes only: a route file picks a screen and sets options
src/features/<name>/     screens, hooks and components one feature owns
src/components/          components shared by two or more features (each with a story)
src/api/                 request(), zod schemas, one file of fetch functions per resource
src/queries/             QueryClient, key factories, queryOptions and mutationOptions
src/store/               Zustand: app-store (saved), session-store (not saved), hooks
src/lib/                 storage, secure store, env, ids, test ids, error copy
src/theme/               tokens and the Unistyles setup
src/i18n/                i18next setup and locale JSON
test/                    Jest setup and cross-cutting tests (boot path, stories)
.maestro/                end-to-end flows
```

A feature never imports from another feature. What two features share moves to
`components`, `queries` or `lib`.

## Code

- Exports go in one block at the bottom of the file. No barrel files.
- Import through `@/`, never `../../`.
- Types come from zod schemas (`z.infer`); no hand-written interface beside a schema.
- `null`, `undefined` and missing keys are resolved once, in the schema or parser. Code
  below it trusts the parsed shape and does not re-check.
- One source of truth per value: never store one value twice, never chain
  `a ?? b ?? c` across owners.
- No nested ternaries. No `as` to silence a type error in a feature;
  narrow with a guard. (`as const`, and a cast in generic plumbing such as a store's
  `merge` or a typed `require`, are fine.)
- Comments only for a trap, a workaround or a reason the code cannot show.
- Colours, spacing and radii come from `src/theme/tokens.ts`; no literals in components.
- User-facing strings, accessibility labels included, come from `src/i18n/locales`.

## React and React Native

- React 19: `ref` is a prop; no `forwardRef`.
- React Compiler memoizes components and hooks. It skips, without an error, a component
  that breaks a rule of React. Each of these turns it off for that component:
  disabling a `react-hooks/*` lint rule, reading or writing `ref.current` during render,
  writing to a module variable during render, returning a bare array instead of JSX.
- A handler that calls another function of the same component is declared after it.
- A list row gets one handler declared on the screen and passes its item back; never an
  inline arrow in `renderItem`.
- Destructure `mutate` from `useMutation()`; the result object is new on every render.
- Keep text inputs uncontrolled where possible; put expensive work behind typing in
  `useDeferredValue` or a transition.
- Read values that live outside React (a cache, a native store, a module variable)
  through `useSyncExternalStore` or a store hook. The compiler caches a plain read.
- Reanimated: read and write shared values with `.get()` and `.set()`. Animate
  `transform` and `opacity`, not `width` or `height`.
- Unistyles restyles React Native's own components on a theme change, with no re-render.
  A third-party component (`expo-image`, FlashList) keeps the old colours: put
  theme-dependent styles on a `View` around it, or wrap it with `withUnistyles`.
- Unistyles: merge styles with an array, never a spread; assign what `useVariants`
  returns and read variant styles from it.
- Android: add `collapsable={false}` to a plain `View` you measure. For an overlay above
  interactive content use `pointerEvents="none"` and no `zIndex`.
- Touch targets are at least 44×44. State is put in words as well as colour.

## Screens that show API data

One hook per screen returns one `phase`: `loading`, `blocked` (nothing to show, with the
problem to explain) or `ready`:

| State                   | Condition                             | Show                                                                                      |
| ----------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------- |
| First load              | `isPending`                           | a skeleton shaped like the content                                                        |
| Refreshing              | `isRefetching` with data              | the data and a small status line                                                          |
| Failed, nothing to show | `isError && !data`                    | full error view; Retry unless 404 or offline                                              |
| Refresh failed          | `isRefetchError`                      | the data and a status line                                                                |
| Offline, data saved     | `useIsOnline()` false                 | the data and "Offline"                                                                    |
| Offline, nothing saved  | `isPending` and `useIsOnline()` false | the offline message; a paused query never errors, so without this the skeleton never ends |

Never replace data with an error. Pull-to-refresh keeps its own flag.

## Writes

- Local (settings, saved ids): a Zustand action.
- Optimistic (comments, likes): `onMutate` adds the change, `onError` removes only that
  change by its id. Never roll back to a snapshot.
- Pessimistic (payment, OTP, login): no `onMutate`, `networkMode: 'always'`.
- Every write gets an id at the tap (`newId()`), sent as `Idempotency-Key`.
- Callbacks live in `mutationOptions`, not in `mutate()`.
- Logout is `logout()` in `src/lib/logout.ts`: the token, the query cache and its saved
  copy, and the user's store slices. A new user slice is added to `clearUserSlices`.
  After it, replace the navigation stack: a screen left mounted keeps its old data.

## Dependencies

- Add native libraries with `npx expo install <name>` so the version fits the SDK.
- Before adding a library, check its size and whether a platform API or an Expo module
  already does the job.
- Import the one thing you use (`@tabler/icons-react-native/IconX`), not the package root
  of an icon or utility set.
- A patched dependency records why and when the patch can be dropped.
