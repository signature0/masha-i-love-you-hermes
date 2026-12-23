#!/usr/bin/env python3
import json, sys

ENDING = {"m": "л", "f": "ла", "n": "ло", "pl": "ли"}

# MISHIMA-MORPH-1: when the level declares a morph block, form checking goes through
# its families (stem last char -> family -> endings). Without a block, ENDING is the
# hardcoded fallback — same as the engine's MORPH_FALLBACK.
def morph_ending(data, stem, key):
    morph = data.get("morph")
    if not morph:
        return stem + ENDING[key]
    fam = morph.get("families", {}).get(stem[-1] if stem else "а")
    if fam is None:
        fam = next(iter(morph.get("families", {})), None)
    if fam is None:
        return stem + ENDING[key]
    row = morph.get("endingsByFamily", {}).get(fam, {})
    return stem + row.get(key, ENDING[key])

def main(path):
    try:
        data = json.load(open(path, encoding="utf-8"))
    except Exception as e:
        print(f"REJECT: cannot read {path}: {e}")
        return 1

    verbs = data.get("verbs", [])
    seen = set()
    rejected = 0
    for v in verbs:
        stem = v.get("past_stem", "")
        forms = v.get("forms", {})
        if v.get("tag") != "regular":
            print(f"REJECT {v.get('infinitive','?')}: missing \"regular\" tag")
            rejected += 1
            continue
        if not stem:
            print(f"REJECT {v.get('infinitive','?')}: empty past_stem")
            rejected += 1
            continue
        if stem in seen:
            print(f"REJECT {v.get('infinitive','?')}: duplicate past_stem '{stem}'")
            rejected += 1
            continue
        seen.add(stem)
        ok = True
        for key, ending in ENDING.items():
            expected = morph_ending(data, stem, key)   # MISHIMA-MORPH-1
            if forms.get(key) != expected:
                print(f"REJECT {v.get('infinitive','?')}: form[{key}] '{forms.get(key)}' != past_stem '{stem}' + -{expected}")
                ok = False
        if not ok:
            rejected += 1

    # MISHIMA-MORPH-1: the morph block must be internally consistent
    morph = data.get("morph")
    if morph:
        keys = morph.get("keys", [])
        fams = morph.get("families", {})
        ebf = morph.get("endingsByFamily", {})
        if not keys or not fams or not ebf:
            print("REJECT morph: missing keys/families/endingsByFamily")
            rejected += 1
        else:
            for fam, row in ebf.items():
                for k in keys:
                    if not row.get(k):
                        print(f"REJECT morph: family '{fam}' missing ending for key '{k}'")
                        rejected += 1
            for vowel, fam in fams.items():
                if fam not in ebf:
                    print(f"REJECT morph: families['{vowel}'] -> unknown family '{fam}'")
                    rejected += 1
            nm = morph.get("nearMiss")
            if nm:
                for fam, rows in nm.items():
                    if fam not in ebf:
                        print(f"REJECT morph.nearMiss: unknown family '{fam}'")
                        rejected += 1
                    for tk, row in rows.items():
                        if tk not in keys:
                            print(f"REJECT morph.nearMiss: unknown target key '{tk}'")
                            rejected += 1
                        if row.get(tk, 0):
                            print(f"REJECT morph.nearMiss: family '{fam}' target '{tk}' has nonzero self-weight")
                            rejected += 1

    print(f"{len(verbs)} entries checked, {rejected} rejected")
    return 1 if rejected else 0

if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "data/level1-past-tense.json"
    sys.exit(main(path))
