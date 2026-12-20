// L054-types: is_array, is_boolean, is_null, is_number, is_object, is_set, is_string, type_name. Its row is in
// DESIGN.md "Leaves".
//
// OPA's eight (topdown/types.go) take any value and never error: each is_* answers whether the value's type is
// the one it names, and type_name answers ast.ValueName of it — "null", "boolean", "number", "string", "array",
// "object" or "set". A false answer is a value like any other, so an expression that is the call itself does not
// hold, while `x := is_array(1)` binds false.

import { defineBuiltin } from '../core/registry.js';
import { isArray, isBoolean, isNumber, isObject, isSet, isString, typeName } from '../core/value.js';

const TESTS = {
  is_array: isArray,
  is_boolean: isBoolean,
  is_null: (v) => v === null,
  is_number: isNumber,
  is_object: isObject,
  is_set: isSet,
  is_string: isString,
};

for (const [name, test] of Object.entries(TESTS)) {
  defineBuiltin(name, { fn: ([v]) => test(v) });
}

defineBuiltin('type_name', { fn: ([v]) => typeName(v) });
