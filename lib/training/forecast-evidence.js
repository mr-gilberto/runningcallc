// Empirical reference ratios, not independently validated individual prediction intervals.
// Reanalysis protocol, source hashes and limitations: docs/forecast-validation.json.
export const RANGE_VERSION = "2026-12-07-v1";
export const RESIDUAL_REFERENCES = Object.freeze([
  {
    "model": "daniels",
    "targetKm": 5,
    "n": 387,
    "low": 0.8867268807989214,
    "high": 1.0333017366117159,
    "sources": [
      8.045,
      10,
      16.09,
      21.0975
    ],
    "sourceSecondsBounds": {
      "10": {
        "min": 1852.4063720703125,
        "max": 6420,
        "n": 134
      },
      "21.0975": {
        "min": 4205,
        "max": 11762,
        "n": 164
      },
      "16.09": {
        "min": 3105,
        "max": 7271.705078125,
        "n": 34
      },
      "8.045": {
        "min": 1496,
        "max": 4401.0478515625,
        "n": 55
      }
    }
  },
  {
    "model": "riegel",
    "targetKm": 5,
    "n": 387,
    "low": 0.8879581532786631,
    "high": 1.03616706911369,
    "sources": [
      8.045,
      10,
      16.09,
      21.0975
    ],
    "sourceSecondsBounds": {
      "10": {
        "min": 1852.4063720703125,
        "max": 6420,
        "n": 134
      },
      "21.0975": {
        "min": 4205,
        "max": 11762,
        "n": 164
      },
      "16.09": {
        "min": 3105,
        "max": 7271.705078125,
        "n": 34
      },
      "8.045": {
        "min": 1496,
        "max": 4401.0478515625,
        "n": 55
      }
    }
  },
  {
    "model": "cameron",
    "targetKm": 5,
    "n": 387,
    "low": 0.8865074570226117,
    "high": 1.0353821622530086,
    "sources": [
      8.045,
      10,
      16.09,
      21.0975
    ],
    "sourceSecondsBounds": {
      "10": {
        "min": 1852.4063720703125,
        "max": 6420,
        "n": 134
      },
      "21.0975": {
        "min": 4205,
        "max": 11762,
        "n": 164
      },
      "16.09": {
        "min": 3105,
        "max": 7271.705078125,
        "n": 34
      },
      "8.045": {
        "min": 1496,
        "max": 4401.0478515625,
        "n": 55
      }
    }
  },
  {
    "model": "daniels",
    "targetKm": 10,
    "n": 278,
    "low": 0.9412768487908807,
    "high": 1.080681332603228,
    "sources": [
      5,
      8.045,
      16.09,
      21.0975
    ],
    "sourceSecondsBounds": {
      "5": {
        "min": 888,
        "max": 2460,
        "n": 134
      },
      "21.0975": {
        "min": 4015,
        "max": 9900,
        "n": 103
      },
      "8.045": {
        "min": 1496,
        "max": 3958.49951171875,
        "n": 24
      },
      "16.09": {
        "min": 3566,
        "max": 7003,
        "n": 17
      }
    }
  },
  {
    "model": "riegel",
    "targetKm": 10,
    "n": 278,
    "low": 0.9389975383459098,
    "high": 1.075259404919984,
    "sources": [
      5,
      8.045,
      16.09,
      21.0975
    ],
    "sourceSecondsBounds": {
      "5": {
        "min": 888,
        "max": 2460,
        "n": 134
      },
      "21.0975": {
        "min": 4015,
        "max": 9900,
        "n": 103
      },
      "8.045": {
        "min": 1496,
        "max": 3958.49951171875,
        "n": 24
      },
      "16.09": {
        "min": 3566,
        "max": 7003,
        "n": 17
      }
    }
  },
  {
    "model": "cameron",
    "targetKm": 10,
    "n": 278,
    "low": 0.9384205228217828,
    "high": 1.0757008421710683,
    "sources": [
      5,
      8.045,
      16.09,
      21.0975
    ],
    "sourceSecondsBounds": {
      "5": {
        "min": 888,
        "max": 2460,
        "n": 134
      },
      "21.0975": {
        "min": 4015,
        "max": 9900,
        "n": 103
      },
      "8.045": {
        "min": 1496,
        "max": 3958.49951171875,
        "n": 24
      },
      "16.09": {
        "min": 3566,
        "max": 7003,
        "n": 17
      }
    }
  },
  {
    "model": "daniels",
    "targetKm": 21.0975,
    "n": 392,
    "low": 0.9505145513600685,
    "high": 1.117376114659853,
    "sources": [
      5,
      8.045,
      10,
      16.09
    ],
    "sourceSecondsBounds": {
      "10": {
        "min": 1839.029052734375,
        "max": 5400,
        "n": 163
      },
      "5": {
        "min": 905.108642578125,
        "max": 2489.1240234375,
        "n": 164
      },
      "16.09": {
        "min": 3389.26171875,
        "max": 7917.0126953125,
        "n": 42
      },
      "8.045": {
        "min": 1460.99755859375,
        "max": 4099.06396484375,
        "n": 23
      }
    }
  },
  {
    "model": "riegel",
    "targetKm": 21.0975,
    "n": 392,
    "low": 0.9526476160744667,
    "high": 1.1179768882602268,
    "sources": [
      5,
      8.045,
      10,
      16.09
    ],
    "sourceSecondsBounds": {
      "10": {
        "min": 1839.029052734375,
        "max": 5400,
        "n": 163
      },
      "5": {
        "min": 905.108642578125,
        "max": 2489.1240234375,
        "n": 164
      },
      "16.09": {
        "min": 3389.26171875,
        "max": 7917.0126953125,
        "n": 42
      },
      "8.045": {
        "min": 1460.99755859375,
        "max": 4099.06396484375,
        "n": 23
      }
    }
  },
  {
    "model": "cameron",
    "targetKm": 21.0975,
    "n": 392,
    "low": 0.9541183966200797,
    "high": 1.1197054481958635,
    "sources": [
      5,
      8.045,
      10,
      16.09
    ],
    "sourceSecondsBounds": {
      "10": {
        "min": 1839.029052734375,
        "max": 5400,
        "n": 163
      },
      "5": {
        "min": 905.108642578125,
        "max": 2489.1240234375,
        "n": 164
      },
      "16.09": {
        "min": 3389.26171875,
        "max": 7917.0126953125,
        "n": 42
      },
      "8.045": {
        "min": 1460.99755859375,
        "max": 4099.06396484375,
        "n": 23
      }
    }
  },
  {
    "model": "daniels",
    "targetKm": 42.195,
    "n": 156,
    "low": 0.9862398298530349,
    "high": 1.1461713003314002,
    "sources": [
      8.045,
      10,
      16.09,
      21.0975
    ],
    "sourceSecondsBounds": {
      "21.0975": {
        "min": 4205,
        "max": 9688.1865234375,
        "n": 124
      },
      "10": {
        "min": 2076.112548828125,
        "max": 2932.72509765625,
        "n": 11
      },
      "8.045": {
        "min": 1826.9998779296875,
        "max": 2278,
        "n": 5
      },
      "16.09": {
        "min": 3105,
        "max": 6382,
        "n": 16
      }
    }
  },
  {
    "model": "riegel",
    "targetKm": 42.195,
    "n": 156,
    "low": 0.9883202695799549,
    "high": 1.1455172984559692,
    "sources": [
      8.045,
      10,
      16.09,
      21.0975
    ],
    "sourceSecondsBounds": {
      "21.0975": {
        "min": 4205,
        "max": 9688.1865234375,
        "n": 124
      },
      "10": {
        "min": 2076.112548828125,
        "max": 2932.72509765625,
        "n": 11
      },
      "8.045": {
        "min": 1826.9998779296875,
        "max": 2278,
        "n": 5
      },
      "16.09": {
        "min": 3105,
        "max": 6382,
        "n": 16
      }
    }
  },
  {
    "model": "cameron",
    "targetKm": 42.195,
    "n": 156,
    "low": 0.9696744355711048,
    "high": 1.123905756065612,
    "sources": [
      8.045,
      10,
      16.09,
      21.0975
    ],
    "sourceSecondsBounds": {
      "21.0975": {
        "min": 4205,
        "max": 9688.1865234375,
        "n": 124
      },
      "10": {
        "min": 2076.112548828125,
        "max": 2932.72509765625,
        "n": 11
      },
      "8.045": {
        "min": 1826.9998779296875,
        "max": 2278,
        "n": 5
      },
      "16.09": {
        "min": 3105,
        "max": 6382,
        "n": 16
      }
    }
  },
  {
    "model": "vickers1",
    "targetKm": 42.195,
    "n": 310,
    "low": 0.9355100626751882,
    "high": 1.0780344265132054,
    "sources": [
      5.0,
      8.045,
      10.0,
      16.09,
      21.0975
    ],
    "sourceSecondsBounds": {
      "5": {
        "min": 951.2847900390625,
        "max": 1710
      },
      "8.045": {
        "min": 1826.9998779296875,
        "max": 3433
      },
      "10": {
        "min": 2076.112548828125,
        "max": 3450.51171875
      },
      "16.09": {
        "min": 3105,
        "max": 6653.82421875
      },
      "21.0975": {
        "min": 3957,
        "max": 9746.34375
      }
    },
    "sourceWeeklyKmBounds": {
      "5": {
        "min": 19.312128,
        "max": 165.76243200000002
      },
      "8.045": {
        "min": 32.18688,
        "max": 104.60736
      },
      "10": {
        "min": 16.09344,
        "max": 152.88768000000002
      },
      "16.09": {
        "min": 24.14016,
        "max": 112.65408000000001
      },
      "21.0975": {
        "min": 16.09344,
        "max": 160.9344
      }
    }
  },
  {
    "model": "vickers2",
    "targetKm": 42.195,
    "n": 156,
    "low": 0.9378341912304264,
    "high": 1.0694173756730745,
    "sources": [
      8.045,
      10,
      16.09,
      21.0975
    ],
    "sourceSecondsBounds": {
      "21.0975": {
        "min": 4205,
        "max": 9688.1865234375,
        "n": 124
      },
      "10": {
        "min": 2076.112548828125,
        "max": 2932.72509765625,
        "n": 11
      },
      "8.045": {
        "min": 1826.9998779296875,
        "max": 2278,
        "n": 5
      },
      "16.09": {
        "min": 3105,
        "max": 6382,
        "n": 16
      }
    }
  },
  {
    "model": "valencia",
    "targetKm": 42.195,
    "n": 124,
    "low": 0.9522121692971234,
    "high": 1.0870841165365959,
    "sources": [
      21.0975
    ],
    "sourceSecondsBounds": {
      "21.0975": {
        "min": 4205,
        "max": 9688.1865234375,
        "n": 124
      }
    }
  }
]);

export function observedRange(model, targetKm, seconds, sourceKm, sourceSeconds, weeklyKm) {
  const reference = RESIDUAL_REFERENCES.find(row => row.model === model && row.targetKm === targetKm);
  if (!reference || !Number.isFinite(seconds) || seconds <= 0 || !reference.sources.includes(sourceKm)) return null;
  const bounds = reference.sourceSecondsBounds[String(sourceKm)];
  if (!bounds || !Number.isFinite(sourceSeconds) || sourceSeconds < bounds.min || sourceSeconds > bounds.max) return null;
  const volume = reference.sourceWeeklyKmBounds?.[String(sourceKm)];
  if (volume && (!Number.isFinite(weeklyKm) || weeklyKm < volume.min || weeklyKm > volume.max)) return null;
  return { low: seconds * reference.low, high: seconds * reference.high, n: reference.n, version: RANGE_VERSION, label: "80% central observado en el estudio; no es probabilidad individual", source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5000509/" };
}
