// L053-object-subset: object.subset. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinObjectSubset (v1/topdown/subset.go): two objects, two sets, two arrays, or an array against a
// set; anything else is the operand error "both arguments object.subset must be of the same type or array and
// set", fatal only when strict (DESIGN.md "Builtin errors"). Objects recurse key by key: a key of sub must stand
// in super with an equal value, or with both values objects, both sets or both arrays subset in their turn (a
// nested array against a nested set does not recurse). Sets compare by membership alone. Arrays ask whether sub
// stands in super as one contiguous run, element for element. An array against a set counts the array's
// elements that stand in the set, repeats counted as they come, until the count reaches the set's size: a
// repeated element can stand in for a missing one, and the empty set is a subset of every array but the empty
// one. All of it is OPA's, quirk for quirk, as its outcomes are the measure.

import { CODES, regoError } from '../core/errors.js';
import { defineBuiltin } from '../core/registry.js';
import { equal, isArray, isObject, isSet } from '../core/value.js';

function setSubset(superSet, subSet) {
  return subSet.values().every((el) => superSet.has(el));
}

// Whether sub stands in super as one contiguous run (OPA's naive search).
function arraySubset(superArr, subArr) {
  if (subArr.length > superArr.length) return false;
  for (let start = 0; start + subArr.length <= superArr.length; start += 1) {
    if (subArr.every((el, i) => equal(superArr[start + i], el))) return true;
  }
  return subArr.length === 0;
}

function arraySetSubset(superArr, subSet) {
  let unmatched = subSet.size;
  for (const el of superArr) {
    if (subSet.has(el)) unmatched -= 1;
    if (unmatched === 0) return true;
  }
  return false;
}

function objectSubset(superObj, subObj) {
  for (const [key, subTerm] of subObj.entries()) {
    if (!superObj.has(key)) return false;
    const superTerm = superObj.get(key);
    if (equal(superTerm, subTerm)) continue;
    if (isObject(superTerm) && isObject(subTerm)) {
      if (!objectSubset(superTerm, subTerm)) return false;
    } else if (isSet(superTerm) && isSet(subTerm)) {
      if (!setSubset(superTerm, subTerm)) return false;
    } else if (isArray(superTerm) && isArray(subTerm)) {
      if (!arraySubset(superTerm, subTerm)) return false;
    } else return false;
  }
  return true;
}

function subset([superTerm, subTerm]) {
  if (isObject(superTerm) && isObject(subTerm)) return objectSubset(superTerm, subTerm);
  if (isSet(superTerm) && isSet(subTerm)) return setSubset(superTerm, subTerm);
  if (isArray(superTerm) && isArray(subTerm)) return arraySubset(superTerm, subTerm);
  if (isArray(superTerm) && isSet(subTerm)) return arraySetSubset(superTerm, subTerm);
  throw regoError(CODES.evalType, 'object.subset: both arguments object.subset must be of the same type or array and set');
}

defineBuiltin('object.subset', { fn: subset });
