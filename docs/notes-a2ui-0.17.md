# A2UI 0.17 API notes

Probed against `@a2ui/react@0.17.0` and `@a2ui/web_core@0.17.0` (runtime import of each entry point).

Present, with the same names the seed uses:

- `@a2ui/react`: `createComponentImplementation`, `MarkdownComponentContext`, `useMarkdownRenderer`, `A2uiSurface`.
- `@a2ui/web_core/catalogs/basic/v1`: `basicCatalog` and every `*Api` the seed imports (`AudioPlayerApi`, `ButtonApi`, `CardApi`, `CheckBoxApi`, `ChoicePickerApi`, `ColumnApi`, `DateTimeInputApi`, `DividerApi`, `IconApi`, `ImageApi`, `ListApi`, `ModalApi`, `RowApi`, `SliderApi`, `TabsApi`, `TextApi`, `TextFieldApi`, `VideoApi`).
- `@a2ui/web_core/v1_0`: `CommonSchemas`.

Not renamed, but located elsewhere than the task text implies:

- `MessageProcessor` is not exported from `@a2ui/react`; it comes from `@a2ui/web_core/v1_0`.
- `basicCatalog` is exported from both `@a2ui/web_core/catalogs/basic/v1` and `@a2ui/web_core/v1_0`.

Also exported by `@a2ui/react` 0.17: `createBinderlessComponentImplementation`, `MarkdownContext`, `useA2uiSurface`, `useNodeView`, `useSignalValue`.

No renames found.
