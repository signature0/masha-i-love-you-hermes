#!/usr/bin/env python3
import json, sys

ENDING = {"m": "л", "f": "ла", "n": "ло", "pl": "ли"}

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
            if forms.get(key) != stem + ending:
                print(f"REJECT {v.get('infinitive','?')}: form[{key}] '{forms.get(key)}' != past_stem '{stem}' + -{ending}")
                ok = False
        if not ok:
            rejected += 1

    print(f"{len(verbs)} entries checked, {rejected} rejected")
    return 1 if rejected else 0

if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "data/level1-past-tense.json"
    sys.exit(main(path))
