import {CommonSchemas, specDef} from '@a2ui/web_core/v1_0';

/**
 * A2UI's common schemas, with the unions the catalog uses over and over named as catalog `$defs`. `toJson` writes
 * each of these once under `$defs` and a `{"$ref": "#/$defs/<name>"}` (with the prop's own description) wherever a
 * prop uses it, instead of the whole union at every prop: the catalog an agent reads is about half the size. Each
 * one validates exactly as A2UI's own does. The rest are A2UI's as they are; `DataBinding` must stay A2UI's own,
 * since `listOf` recognises a list prop by it.
 */
export const C = {
  ...CommonSchemas,
  DynamicString: specDef('DynamicString', CommonSchemas.DynamicString),
  DynamicNumber: specDef('DynamicNumber', CommonSchemas.DynamicNumber),
  DynamicBoolean: specDef('DynamicBoolean', CommonSchemas.DynamicBoolean),
  DynamicStringList: specDef('DynamicStringList', CommonSchemas.DynamicStringList),
  DynamicValue: specDef('DynamicValue', CommonSchemas.DynamicValue),
  Action: specDef('Action', CommonSchemas.Action),
  CheckRule: specDef('CheckRule', CommonSchemas.CheckRule),
  AccessibilityAttributes: specDef('AccessibilityAttributes', CommonSchemas.AccessibilityAttributes),
  ChildList: specDef('ChildList', CommonSchemas.ChildList),
};
