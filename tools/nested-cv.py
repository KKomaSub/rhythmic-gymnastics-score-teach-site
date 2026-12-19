"""Offline, athlete-disjoint Ridge baseline. Never exports a model for the site."""
from collections import Counter
import json
import sys
import unicodedata

import numpy as np
from sklearn.linear_model import Ridge
from sklearn.model_selection import LeaveOneGroupOut
from sklearn.preprocessing import StandardScaler

COLUMNS = {
    "body": ["body", "high", "extended", "range"],
    "app": ["handling", "travel", "simultaneous", "arm"],
    "a": ["accent", "variation", "artistic"],
    "e": ["knee", "steadiness", "execution"],
}
GRID = [0.1, 1, 10, 100, 1000]


def identity(r, key):
    value = r.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(key)
    return unicodedata.normalize("NFKC", value.strip()).casefold()


def ridge(x, y, athletes, train, test, alpha):
    groups = athletes[train]
    counts = Counter(groups)
    weights = np.array([1 / counts[g] for g in groups])
    weights /= weights.mean()
    scale = StandardScaler().fit(x[train], sample_weight=weights)
    fit = Ridge(alpha=alpha).fit(scale.transform(x[train]), y[train], sample_weight=weights)
    return fit.predict(scale.transform(x[test]))


def select(x, y, athletes):
    def loss(alpha):
        return np.mean([np.mean(abs(y[va] - ridge(x, y, athletes, tr, va, alpha)))
                        for tr, va in LeaveOneGroupOut().split(x, y, athletes)])
    return min(GRID, key=lambda a: (loss(a), -a))


def benchmark(source):
    ids = [identity(r, 'routineId') for r in source]
    if len(set(ids)) != len(ids):
        raise ValueError('same routine appears twice')
    for r in source:
        identity(r, 'athleteId')
    rows = [r for r in source if not r.get('error')]
    groups = np.array([identity(r, 'athleteId') for r in rows])
    if len(set(groups)) < 3:
        raise ValueError('need three or more distinct observed athletes')
    out = [{'athleteId': r['athleteId'], 'routineId': r['routineId'], 'pred': {}, 'alpha': {}}
           for r in rows]
    for key, names in COLUMNS.items():
        x = np.array([[r['v'][k] for k in names] for r in rows], dtype=float)
        y = np.array([r['expected'][key] for r in rows], dtype=float)
        if not np.isfinite(x).all() or not np.isfinite(y).all():
            raise ValueError('missing feature or target for '+key)
        for tr, te in LeaveOneGroupOut().split(x, y, groups):
            alpha = select(x[tr], y[tr], groups[tr])
            raw = ridge(x, y, groups, tr, te, alpha)
            unit = 100 if key in ('body','app') else 50
            pred = np.floor(np.maximum(0,raw) * 1000 / unit + .5) * unit
            if key in ('a','e'):
                pred = np.minimum(10000, pred)
            for i, score in zip(te, pred):
                out[i]['pred'][key] = int(score)
                out[i]['alpha'][key] = alpha
    for r, item in zip(rows, out):
        pred = item['pred']
        pred['d'] = pred['body'] + pred['app']
        pred['p'] = round(1000 * r['p'])
        pred['total'] = max(0, pred['d'] + pred['a'] + pred['e'] - pred['p'])
        item['error'] = {k: (v-round(r['expected'][k]*1000))/1000 for k, v in pred.items()}
        item['pred'] = {k:v/1000 for k,v in pred.items()}
    stats = {}
    for key in out[0]['pred']:
        err = np.array([item['error'][key] for item in out])
        stats[key] = dict(mae=np.abs(err).mean(), bias=err.mean(), max=np.abs(err).max(),
                          macroMAE=np.mean([np.abs(err[groups==g]).mean() for g in sorted(set(groups))]),
                          exactRate=int(sum(err==0))/len(source))
    return dict(mode='offline-only', required=len(source), scored=len(rows), groups=len(set(groups)),
                coverage=len(rows)/len(source), excluded=[r for r in source if r.get('error')],
                stats=stats, rows=out)


if __name__ == '__main__':
    with open(sys.argv[1], encoding='utf8') as f:
        print(json.dumps(benchmark(json.load(f)), indent=2, ensure_ascii=False, allow_nan=False))
