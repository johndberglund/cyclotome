/**
 * User-Contributed Cyclotomic Presets (Exact Q(zeta_{2n}) JSON Definitions)
 *
 * Each exported builder returns a fresh deep clone of its exact cyclotomic
 * preset payload so interactive edits never mutate the catalog templates.
 */

const USER_PRESET_TEMPLATES = {
  "penroseKiteDartCurve": {
    "id": "penrose-kite-dart-curve-5",
    "name": "Penrose Kite & Dart Space-Filling Curve",
    "description": "14-tile Penrose P2 kite & dart shrubbery (λ = φ, Overhang Mode) tracing a single unbroken closed space-filling curve.",
    "n": 5,
    "allowOverhangs": true,
    "inflation": {
      "scale": 1.618033988749895,
      "angleRad": 0,
      "re": 1.618033988749895,
      "im": 0,
      "cyc": {
        "coeffs": [
          0,
          1,
          0,
          0,
          -1
        ],
        "denom": 1
      },
      "label": "φ ≈ 1.6180"
    },
    "tiles": [
      {
        "id": "penrose_kite",
        "name": "Penrose Kite",
        "color": "#DBEAFE",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              2,
              1,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 3
            },
            {
              "type": "midpoint",
              "index": 0
            }
          ]
        },
        "paths": []
      },
      {
        "id": "penrose_dart",
        "name": "Penrose Dart",
        "color": "#FFE4E6",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              0,
              3,
              0,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 3
            },
            {
              "type": "midpoint",
              "index": 0
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my3z66w9_xbvyy",
        "name": "Penrose Kite Copy",
        "color": "#D1FAE5",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              2,
              1,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 3
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my3z67ii_px3qg",
        "name": "Penrose Kite Copy 2",
        "color": "#EDE9FE",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              2,
              1,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 0
            },
            {
              "type": "midpoint",
              "index": 1
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my3za0nl_h1xcf",
        "name": "Penrose Kite Copy 3",
        "color": "#FFE4E6",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              2,
              1,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 3
            },
            {
              "type": "midpoint",
              "index": 1
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my3zazo9_3m5r0",
        "name": "Penrose Kite Copy 4",
        "color": "#E0F2FE",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              2,
              1,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 0
            },
            {
              "type": "midpoint",
              "index": 2
            },
            {
              "type": "midpoint",
              "index": 1
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my3zc2bt_vij37",
        "name": "Penrose Dart Copy",
        "color": "#FEF9C3",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              0,
              3,
              0,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 1
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my3zes4h_pu1lm",
        "name": "Penrose Kite Copy 5",
        "color": "#F3E8FF",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              2,
              1,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 1
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my3zh1io_g0wdx",
        "name": "Penrose Kite Copy 6",
        "color": "#CCFBF1",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              2,
              1,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 1
            },
            {
              "type": "midpoint",
              "index": 3
            },
            {
              "type": "midpoint",
              "index": 0
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my3zkkgx_4r9y0",
        "name": "Penrose Kite Copy 7",
        "color": "#FFEDD5",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              2,
              1,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 2
            },
            {
              "type": "midpoint",
              "index": 1
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my3zlqw1_yo663",
        "name": "Penrose Kite Copy 8",
        "color": "#DBEAFE",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              2,
              1,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 3
            },
            {
              "type": "midpoint",
              "index": 1
            },
            {
              "type": "midpoint",
              "index": 2
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my3zwlyo_jlony",
        "name": "Penrose Dart Copy 2",
        "color": "#FEF3C7",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              0,
              3,
              0,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 0
            },
            {
              "type": "midpoint",
              "index": 1
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my400ofs_c2nht",
        "name": "Penrose Kite Copy 9",
        "color": "#D1FAE5",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              2,
              1,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 3
            },
            {
              "type": "midpoint",
              "index": 0
            },
            {
              "type": "midpoint",
              "index": 2
            },
            {
              "type": "midpoint",
              "index": 1
            }
          ]
        },
        "paths": []
      },
      {
        "id": "tile_my4063h4_cee9j",
        "name": "Penrose Dart Copy 3",
        "color": "#EDE9FE",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              0,
              3,
              0,
              1,
              -1
            ],
            "denom": 4
          },
          "ports": [
            {
              "type": "midpoint",
              "index": 3
            }
          ]
        },
        "paths": []
      }
    ],
    "rules": {
      "penrose_kite": {
        "placements": [
          {
            "uid": "pl_my3zagvl_0sykg",
            "tileId": "tile_my3za0nl_h1xcf",
            "origin": {
              "coeffs": [
                0,
                2,
                -1,
                1,
                -2
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                7,
                3,
                9,
                9
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zbstk_9a4oo",
            "tileId": "tile_my3zazo9_3m5r0",
            "origin": {
              "coeffs": [
                0,
                1,
                1,
                1,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                2,
                3
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zcfm9_atjax",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "penrose_dart": {
        "placements": [
          {
            "uid": "pl_my3zgkyq_bnw31",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                2,
                0,
                1,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                2,
                8
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zj4z6_pq5me",
            "tileId": "tile_my3zh1io_g0wdx",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my3z66w9_xbvyy": {
        "placements": [
          {
            "uid": "pl_my3zdqse_2yxf6",
            "tileId": "tile_my3zazo9_3m5r0",
            "origin": {
              "coeffs": [
                0,
                1,
                1,
                1,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                2,
                3
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zdqse_iwbul",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zfmdl_vcfa8",
            "tileId": "tile_my3zes4h_pu1lm",
            "origin": {
              "coeffs": [
                2,
                0,
                1,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                2,
                8
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my3z67ii_px3qg": {
        "placements": [
          {
            "uid": "pl_my3zdxwr_ylhby",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zl59k_m0hpo",
            "tileId": "tile_my3zkkgx_4r9y0",
            "origin": {
              "coeffs": [
                1,
                0,
                2,
                0,
                1
              ],
              "denom": 1,
              "steps": [
                0,
                2,
                2,
                4
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zv8x5_ceau4",
            "tileId": "tile_my3zh1io_g0wdx",
            "origin": {
              "coeffs": [
                0,
                2,
                -1,
                1,
                -2
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                7,
                3,
                9,
                9
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my3za0nl_h1xcf": {
        "placements": [
          {
            "uid": "pl_my3ze72b_1sp1x",
            "tileId": "tile_my3zazo9_3m5r0",
            "origin": {
              "coeffs": [
                0,
                1,
                1,
                1,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                2,
                3
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3ze72b_t44bu",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3znau2_iprch",
            "tileId": "tile_my3z67ii_px3qg",
            "origin": {
              "coeffs": [
                0,
                2,
                -1,
                1,
                -2
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                7,
                3,
                9,
                9
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my3zazo9_3m5r0": {
        "placements": [
          {
            "uid": "pl_my3zec4z_trvjy",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3ztizv_ujm64",
            "tileId": "tile_my3zh1io_g0wdx",
            "origin": {
              "coeffs": [
                2,
                0,
                1,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                2,
                8
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zvpu9_bg7o4",
            "tileId": "tile_my3zlqw1_yo663",
            "origin": {
              "coeffs": [
                -1,
                2,
                0,
                2,
                -1
              ],
              "denom": 1,
              "steps": [
                5,
                1,
                1,
                3,
                3,
                9
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my3zc2bt_vij37": {
        "placements": [
          {
            "uid": "pl_my3zw7dd_xoe2x",
            "tileId": "tile_my3zes4h_pu1lm",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zxbl4_iy1x2",
            "tileId": "tile_my3zwlyo_jlony",
            "origin": {
              "coeffs": [
                2,
                0,
                1,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                2,
                8
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my3zes4h_pu1lm": {
        "placements": [
          {
            "uid": "pl_my3zes4h_sdk81",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zxthk_qwouz",
            "tileId": "tile_my3z67ii_px3qg",
            "origin": {
              "coeffs": [
                2,
                0,
                1,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                2,
                8
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zy3co_qoyhj",
            "tileId": "tile_my3zkkgx_4r9y0",
            "origin": {
              "coeffs": [
                -1,
                2,
                0,
                2,
                -1
              ],
              "denom": 1,
              "steps": [
                5,
                1,
                1,
                3,
                3,
                9
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my3zh1io_g0wdx": {
        "placements": [
          {
            "uid": "pl_my3zh1ip_gosk3",
            "tileId": "tile_my3zazo9_3m5r0",
            "origin": {
              "coeffs": [
                0,
                1,
                1,
                1,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                2,
                3
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zh1ip_8emci",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zymkx_x6l3i",
            "tileId": "tile_my3zh1io_g0wdx",
            "origin": {
              "coeffs": [
                0,
                2,
                -1,
                1,
                -2
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                7,
                3,
                9,
                9
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my3zkkgx_4r9y0": {
        "placements": [
          {
            "uid": "pl_my3zkkgx_wev9v",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zz34q_uvx5d",
            "tileId": "tile_my3z67ii_px3qg",
            "origin": {
              "coeffs": [
                0,
                2,
                -1,
                1,
                -2
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                7,
                3,
                9,
                9
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my3zzrbt_8ofnn",
            "tileId": "tile_my3zlqw1_yo663",
            "origin": {
              "coeffs": [
                1,
                0,
                2,
                0,
                1
              ],
              "denom": 1,
              "steps": [
                0,
                2,
                2,
                4
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my3zlqw1_yo663": {
        "placements": [
          {
            "uid": "pl_my3zlqw1_glgsb",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my4007j5_bap6b",
            "tileId": "tile_my3z67ii_px3qg",
            "origin": {
              "coeffs": [
                2,
                0,
                1,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                2,
                8
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my4010ow_o22cr",
            "tileId": "tile_my400ofs_c2nht",
            "origin": {
              "coeffs": [
                0,
                1,
                1,
                1,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                2,
                3
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my3zwlyo_jlony": {
        "placements": [
          {
            "uid": "pl_my401e6g_2a49x",
            "tileId": "tile_my3z67ii_px3qg",
            "origin": {
              "coeffs": [
                1,
                -1,
                1,
                -1,
                1
              ],
              "denom": 1,
              "steps": [
                0,
                6,
                2,
                8,
                4
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my401p4g_k4rru",
            "tileId": "tile_my3zwlyo_jlony",
            "origin": {
              "coeffs": [
                2,
                0,
                1,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                2,
                8
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my400ofs_c2nht": {
        "placements": [
          {
            "uid": "pl_my400ofs_vr7ct",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my40204o_0ra98",
            "tileId": "tile_my400ofs_c2nht",
            "origin": {
              "coeffs": [
                -1,
                2,
                0,
                2,
                -1
              ],
              "denom": 1,
              "steps": [
                5,
                1,
                1,
                3,
                3,
                9
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my402di0_c9d9w",
            "tileId": "tile_my3zh1io_g0wdx",
            "origin": {
              "coeffs": [
                2,
                0,
                1,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                2,
                8
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my4063h4_cee9j": {
        "placements": [
          {
            "uid": "pl_my4063h5_w43mm",
            "tileId": "tile_my3zc2bt_vij37",
            "origin": {
              "coeffs": [
                2,
                0,
                1,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                2,
                8
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my406p10_i3v98",
            "tileId": "tile_my3za0nl_h1xcf",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          }
        ]
      }
    },
    "seedPatch": [
      {
        "uid": "pl_my4056rl_57eik",
        "tileId": "penrose_dart",
        "origin": {
          "coeffs": [
            -5,
            0,
            0,
            0,
            0
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": false,
        "reversePath": false
      },
      {
        "uid": "pl_my40590w_fxccy",
        "tileId": "penrose_dart",
        "origin": {
          "coeffs": [
            -5,
            0,
            0,
            0,
            0
          ],
          "denom": 8
        },
        "rotation": 8,
        "reflected": false,
        "reversePath": false
      },
      {
        "uid": "pl_my405fdv_9vdsv",
        "tileId": "penrose_dart",
        "origin": {
          "coeffs": [
            -5,
            0,
            0,
            0,
            0
          ],
          "denom": 8
        },
        "rotation": 6,
        "reflected": false,
        "reversePath": false
      },
      {
        "uid": "pl_my405s5c_p32ze",
        "tileId": "tile_my3zwlyo_jlony",
        "origin": {
          "coeffs": [
            -5,
            0,
            0,
            0,
            0
          ],
          "denom": 8
        },
        "rotation": 2,
        "reflected": false,
        "reversePath": false
      },
      {
        "uid": "pl_my406v80_e8e63",
        "tileId": "tile_my4063h4_cee9j",
        "origin": {
          "coeffs": [
            -5,
            0,
            0,
            0,
            0
          ],
          "denom": 8
        },
        "rotation": 4,
        "reflected": false,
        "reversePath": false
      }
    ],
    "defaultExplorer": {
      "iterationDepth": 5,
      "curveMode": "tree",
      "offsetWidth": 0.14,
      "bezierSmooth": true,
      "bezierTension": 0.65,
      "showTiles": true,
      "showTree": true,
      "showCurves": true
    }
  },
  "pautzeCurve": {
    "id": "pautze-curve-5",
    "name": "Pautze 5-Fold Space-Filling Curve",
    "description": "4-tile golden-ratio substitution (λ = φ) with directed tile paths forming a 5-fold quasiperiodic space-filling curve.",
    "n": 5,
    "allowOverhangs": false,
    "inflation": {
      "scale": 1.618033988749895,
      "angleRad": -6.861555643110582e-17,
      "re": 1.618033988749895,
      "im": -1.1102230246251565e-16,
      "cyc": {
        "coeffs": [
          1,
          0,
          1,
          -1,
          0
        ],
        "denom": 1
      },
      "label": "φ ≈ 1.6180 (exact)"
    },
    "tiles": [
      {
        "id": "tile_my5f2aj5_ijils",
        "name": "Shape 1",
        "color": "#FFE4E6",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              2
            ]
          },
          {
            "coeffs": [
              0,
              0,
              1,
              -1,
              0
            ],
            "denom": 1,
            "steps": [
              2,
              8
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              0,
              0,
              2,
              -1,
              0
            ],
            "denom": 3
          },
          "ports": []
        },
        "paths": [
          {
            "directed": true,
            "points": [
              {
                "coeffs": [
                  0,
                  0,
                  0,
                  0,
                  0
                ],
                "denom": 1,
                "steps": []
              },
              {
                "coeffs": [
                  0,
                  0,
                  2,
                  -1,
                  0
                ],
                "denom": 3
              },
              {
                "coeffs": [
                  0,
                  0,
                  1,
                  0,
                  0
                ],
                "denom": 1,
                "steps": [
                  2
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "tile_my5f2rah_qql2z",
        "name": "Shape 2",
        "color": "#E0F2FE",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              2
            ]
          },
          {
            "coeffs": [
              0,
              0,
              1,
              -1,
              0
            ],
            "denom": 1,
            "steps": [
              2,
              8
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              0,
              0,
              2,
              -1,
              0
            ],
            "denom": 3
          },
          "ports": []
        },
        "paths": [
          {
            "directed": true,
            "points": [
              {
                "coeffs": [
                  0,
                  0,
                  0,
                  0,
                  0
                ],
                "denom": 1,
                "steps": []
              },
              {
                "coeffs": [
                  0,
                  0,
                  2,
                  -1,
                  0
                ],
                "denom": 3
              },
              {
                "coeffs": [
                  0,
                  0,
                  1,
                  0,
                  0
                ],
                "denom": 1,
                "steps": [
                  2
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "tile_my5f30y8_iip38",
        "name": "Shape 3",
        "color": "#EDE9FE",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              9
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              0,
              2,
              0,
              0,
              -1
            ],
            "denom": 3
          },
          "ports": []
        },
        "paths": [
          {
            "directed": true,
            "points": [
              {
                "coeffs": [
                  0,
                  0,
                  0,
                  0,
                  0
                ],
                "denom": 1,
                "steps": []
              },
              {
                "coeffs": [
                  0,
                  2,
                  0,
                  0,
                  -1
                ],
                "denom": 3
              },
              {
                "coeffs": [
                  0,
                  1,
                  0,
                  0,
                  -1
                ],
                "denom": 1,
                "steps": [
                  1,
                  9
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "tile_my5f3dds_wz3sa",
        "name": "Shape 4",
        "color": "#D1FAE5",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              0,
              0,
              1,
              -1
            ],
            "denom": 1,
            "steps": [
              3,
              9
            ]
          },
          {
            "coeffs": [
              0,
              1,
              -1,
              1,
              -1
            ],
            "denom": 1,
            "steps": [
              3,
              9,
              1,
              7
            ]
          },
          {
            "coeffs": [
              -1,
              1,
              -1,
              1,
              -2
            ],
            "denom": 1,
            "steps": [
              3,
              9,
              1,
              7,
              9,
              5
            ]
          },
          {
            "coeffs": [
              -1,
              1,
              -2,
              2,
              -2
            ],
            "denom": 1,
            "steps": [
              3,
              9,
              1,
              7,
              9,
              5,
              7,
              3
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              -2,
              3,
              -4,
              5,
              -6
            ],
            "denom": 5
          },
          "ports": []
        },
        "paths": [
          {
            "directed": true,
            "points": [
              {
                "coeffs": [
                  0,
                  0,
                  0,
                  0,
                  0
                ],
                "denom": 1,
                "steps": []
              },
              {
                "coeffs": [
                  -2,
                  3,
                  -4,
                  5,
                  -6
                ],
                "denom": 5
              },
              {
                "coeffs": [
                  -1,
                  1,
                  -1,
                  1,
                  -2
                ],
                "denom": 1,
                "steps": [
                  3,
                  9,
                  1,
                  7,
                  9,
                  5
                ]
              }
            ]
          }
        ]
      }
    ],
    "rules": {
      "tile_my5f2aj5_ijils": {
        "placements": [
          {
            "uid": "pl_my5f68cr_boc2z",
            "tileId": "tile_my5f2rah_qql2z",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 2,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my5f6kq3_m7gxc",
            "tileId": "tile_my5f30y8_iip38",
            "origin": {
              "coeffs": [
                1,
                0,
                1,
                0,
                1
              ],
              "denom": 1,
              "steps": [
                0,
                2,
                4
              ]
            },
            "rotation": 8,
            "reflected": true,
            "reversePath": true
          }
        ]
      },
      "tile_my5f2rah_qql2z": {
        "placements": [
          {
            "uid": "pl_my5f7l7h_1gvnt",
            "tileId": "tile_my5f2aj5_ijils",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 2,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my5f7int_kllyb",
            "tileId": "tile_my5f30y8_iip38",
            "origin": {
              "coeffs": [
                1,
                0,
                1,
                0,
                1
              ],
              "denom": 1,
              "steps": [
                0,
                2,
                4
              ]
            },
            "rotation": 8,
            "reflected": true,
            "reversePath": true
          }
        ]
      },
      "tile_my5f30y8_iip38": {
        "placements": [
          {
            "uid": "pl_my5f8b6z_ksfsa",
            "tileId": "tile_my5f2rah_qql2z",
            "origin": {
              "coeffs": [
                0,
                1,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                1
              ]
            },
            "rotation": 8,
            "reflected": true,
            "reversePath": true
          },
          {
            "uid": "pl_my5f7wj5_yvta6",
            "tileId": "tile_my5f3dds_wz3sa",
            "origin": {
              "coeffs": [
                0,
                1,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                1
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my5f85va_7sxv9",
            "tileId": "tile_my5f2rah_qql2z",
            "origin": {
              "coeffs": [
                -1,
                2,
                -1,
                1,
                -2
              ],
              "denom": 1,
              "steps": [
                5,
                1,
                1,
                7,
                3,
                9,
                9
              ]
            },
            "rotation": 2,
            "reflected": true,
            "reversePath": false
          }
        ]
      },
      "tile_my5f3dds_wz3sa": {
        "placements": [
          {
            "uid": "pl_my5f8yb5_9xr6q",
            "tileId": "tile_my5f30y8_iip38",
            "origin": {
              "coeffs": [
                -4,
                5,
                -5,
                4,
                -5
              ],
              "denom": 1,
              "steps": [
                5,
                5,
                5,
                5,
                1,
                1,
                1,
                1,
                1,
                7,
                7,
                7,
                7,
                7,
                3,
                3,
                3,
                3,
                9,
                9,
                9,
                9,
                9
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": true
          },
          {
            "uid": "pl_my5f9g2g_n2wvd",
            "tileId": "tile_my5f30y8_iip38",
            "origin": {
              "coeffs": [
                -3,
                4,
                -4,
                3,
                -4
              ],
              "denom": 1,
              "steps": [
                5,
                5,
                5,
                1,
                1,
                1,
                1,
                7,
                7,
                7,
                7,
                3,
                3,
                3,
                9,
                9,
                9,
                9
              ]
            },
            "rotation": 4,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my5f8sbm_9dyao",
            "tileId": "tile_my5f2rah_qql2z",
            "origin": {
              "coeffs": [
                -1,
                2,
                -1,
                1,
                -1
              ],
              "denom": 1,
              "steps": [
                5,
                1,
                1,
                7,
                3,
                9
              ]
            },
            "rotation": 8,
            "reflected": true,
            "reversePath": true
          },
          {
            "uid": "pl_my5f9xwg_dyp4c",
            "tileId": "tile_my5f30y8_iip38",
            "origin": {
              "coeffs": [
                -3,
                4,
                -3,
                3,
                -3
              ],
              "denom": 1,
              "steps": [
                5,
                5,
                5,
                1,
                1,
                1,
                1,
                7,
                7,
                7,
                3,
                3,
                3,
                9,
                9,
                9
              ]
            },
            "rotation": 8,
            "reflected": false,
            "reversePath": false
          }
        ]
      }
    },
    "seedPatch": [
      {
        "uid": "pl_my5fdoer_x2d75",
        "tileId": "tile_my5f3dds_wz3sa",
        "origin": {
          "coeffs": [
            7,
            0,
            0,
            22,
            0
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": false,
        "reversePath": false
      },
      {
        "uid": "pl_my5fkffc_1ogqd",
        "tileId": "tile_my5f2aj5_ijils",
        "origin": {
          "coeffs": [
            1,
            0,
            0,
            13,
            0
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": false,
        "reversePath": false
      },
      {
        "uid": "pl_my5fkicr_cynv7",
        "tileId": "tile_my5f2rah_qql2z",
        "origin": {
          "coeffs": [
            17,
            0,
            0,
            17,
            0
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": false,
        "reversePath": false
      },
      {
        "uid": "pl_my5fkkps_33gck",
        "tileId": "tile_my5f30y8_iip38",
        "origin": {
          "coeffs": [
            7,
            0,
            0,
            13,
            0
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": false,
        "reversePath": false
      }
    ],
    "defaultExplorer": {
      "iterationDepth": 4,
      "curveMode": "path",
      "offsetWidth": 0.14,
      "bezierSmooth": true,
      "bezierTension": 0.45,
      "showTiles": true,
      "showTree": false,
      "showCurves": true
    }
  },
  "peanoCurve": {
    "id": "peano-curve-2",
    "name": "Peano Space-Filling Curve",
    "description": "Classic 3×3 square substitution in Q(ζ₄) (λ = 3) with reflected child placements tracing a single continuous Peano curve.",
    "n": 2,
    "allowOverhangs": false,
    "inflation": {
      "scale": 3,
      "angleRad": 0,
      "re": 3,
      "im": 0,
      "cyc": {
        "coeffs": [
          3,
          0
        ],
        "denom": 1
      },
      "label": "3 (exact)"
    },
    "tiles": [
      {
        "id": "tile_my6n3enh_hyjvt",
        "name": "Shape 1",
        "color": "#FEF3C7",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              1,
              0
            ],
            "denom": 1,
            "steps": [
              0
            ]
          },
          {
            "coeffs": [
              1,
              1
            ],
            "denom": 1,
            "steps": [
              0,
              1
            ]
          },
          {
            "coeffs": [
              0,
              1
            ],
            "denom": 1,
            "steps": [
              0,
              1,
              2
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              1
            ],
            "denom": 2
          },
          "ports": []
        },
        "paths": [
          {
            "directed": true,
            "points": [
              {
                "coeffs": [
                  1,
                  1
                ],
                "denom": 2
              }
            ]
          }
        ]
      }
    ],
    "rules": {
      "tile_my6n3enh_hyjvt": {
        "placements": [
          {
            "uid": "pl_my6n3xgf_76ogn",
            "tileId": "tile_my6n3enh_hyjvt",
            "origin": {
              "coeffs": [
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6n40vd_zntj8",
            "tileId": "tile_my6n3enh_hyjvt",
            "origin": {
              "coeffs": [
                1,
                1
              ],
              "denom": 1,
              "steps": [
                0,
                1
              ]
            },
            "rotation": 2,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my6n42z2_4yhtv",
            "tileId": "tile_my6n3enh_hyjvt",
            "origin": {
              "coeffs": [
                0,
                2
              ],
              "denom": 1,
              "steps": [
                1,
                1
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6n4z2l_4nmw8",
            "tileId": "tile_my6n3enh_hyjvt",
            "origin": {
              "coeffs": [
                1,
                3
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                1,
                1
              ]
            },
            "rotation": 0,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my6n4zwz_i6yi8",
            "tileId": "tile_my6n3enh_hyjvt",
            "origin": {
              "coeffs": [
                2,
                2
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                1,
                1
              ]
            },
            "rotation": 2,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6n52nf_ne695",
            "tileId": "tile_my6n3enh_hyjvt",
            "origin": {
              "coeffs": [
                1,
                1
              ],
              "denom": 1,
              "steps": [
                0,
                1
              ]
            },
            "rotation": 0,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my6n54kv_l4gza",
            "tileId": "tile_my6n3enh_hyjvt",
            "origin": {
              "coeffs": [
                2,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6n56df_p0vvb",
            "tileId": "tile_my6n3enh_hyjvt",
            "origin": {
              "coeffs": [
                3,
                1
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                0,
                1
              ]
            },
            "rotation": 2,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my6n585g_2f5oe",
            "tileId": "tile_my6n3enh_hyjvt",
            "origin": {
              "coeffs": [
                2,
                2
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                1,
                1
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          }
        ]
      }
    },
    "seedPatch": [
      {
        "uid": "pl_my6n5gtj_uyncr",
        "tileId": "tile_my6n3enh_hyjvt",
        "origin": {
          "coeffs": [
            1,
            8
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": false,
        "reversePath": false
      }
    ],
    "defaultExplorer": {
      "iterationDepth": 2,
      "curveMode": "path",
      "offsetWidth": 0.14,
      "bezierSmooth": true,
      "bezierTension": 0.45,
      "showTiles": true,
      "showTree": false,
      "showCurves": true
    }
  },
  "sierpinskiCurve": {
    "id": "sierpinski-curve-4",
    "name": "Sierpinski Space-Filling Curve",
    "description": "Right-isosceles triangle substitution (λ = 2) around a 4-triangle square seed tracing the classic closed Sierpinski curve.",
    "n": 4,
    "allowOverhangs": false,
    "inflation": {
      "scale": 2,
      "angleRad": 0,
      "re": 2,
      "im": 0,
      "cyc": {
        "coeffs": [
          2,
          0,
          0,
          0
        ],
        "denom": 1
      },
      "label": "2 (exact)"
    },
    "tiles": [
      {
        "id": "tile_my6neyfo_8i9y1",
        "name": "Shape 2",
        "color": "#FEF3C7",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              7
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              0,
              2,
              0,
              -1
            ],
            "denom": 3
          },
          "ports": []
        },
        "paths": [
          {
            "directed": true,
            "points": [
              {
                "coeffs": [
                  0,
                  2,
                  0,
                  -1
                ],
                "denom": 3
              }
            ]
          }
        ]
      }
    ],
    "rules": {
      "tile_my6neyfo_8i9y1": {
        "placements": [
          {
            "uid": "pl_my6nfqfx_ly7nv",
            "tileId": "tile_my6neyfo_8i9y1",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6nfyor_npkl4",
            "tileId": "tile_my6neyfo_8i9y1",
            "origin": {
              "coeffs": [
                0,
                1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                1,
                7
              ]
            },
            "rotation": 2,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6ng7g4_69r2r",
            "tileId": "tile_my6neyfo_8i9y1",
            "origin": {
              "coeffs": [
                0,
                2,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                1
              ]
            },
            "rotation": 6,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6ngjnh_npixt",
            "tileId": "tile_my6neyfo_8i9y1",
            "origin": {
              "coeffs": [
                0,
                1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                1,
                7
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          }
        ]
      }
    },
    "seedPatch": [
      {
        "uid": "pl_my6ngz3d_19kr0",
        "tileId": "tile_my6neyfo_8i9y1",
        "origin": {
          "coeffs": [
            -1,
            8,
            7,
            -8
          ],
          "denom": 8
        },
        "rotation": 4,
        "reflected": true,
        "reversePath": false
      },
      {
        "uid": "pl_my6nh3e5_9o5e8",
        "tileId": "tile_my6neyfo_8i9y1",
        "origin": {
          "coeffs": [
            -1,
            0,
            7,
            0
          ],
          "denom": 8
        },
        "rotation": 2,
        "reflected": true,
        "reversePath": false
      },
      {
        "uid": "pl_my6nhg0m_94m55",
        "tileId": "tile_my6neyfo_8i9y1",
        "origin": {
          "coeffs": [
            -1,
            8,
            7,
            8
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": true,
        "reversePath": false
      },
      {
        "uid": "pl_my6nhlqn_tsu12",
        "tileId": "tile_my6neyfo_8i9y1",
        "origin": {
          "coeffs": [
            -1,
            16,
            7,
            0
          ],
          "denom": 8
        },
        "rotation": 6,
        "reflected": true,
        "reversePath": false
      },
      {
        "uid": "pl_my6nhs27_dpihm",
        "tileId": "tile_my6neyfo_8i9y1",
        "origin": {
          "coeffs": [
            -1,
            8,
            7,
            -8
          ],
          "denom": 8
        },
        "rotation": 4,
        "reflected": true,
        "reversePath": false
      }
    ],
    "defaultExplorer": {
      "iterationDepth": 3,
      "curveMode": "path",
      "offsetWidth": 0.14,
      "bezierSmooth": true,
      "bezierTension": 0.45,
      "showTiles": true,
      "showTree": false,
      "showCurves": true
    }
  },
  "sphinxSubstitution": {
    "id": "sphinx-substitution-3",
    "name": "Sphinx Substitution",
    "description": "Classic 2-tile chiral sphinx rep-tile substitution (λ = 2) on the triangular lattice with 6 unit directions.",
    "n": 3,
    "allowOverhangs": false,
    "inflation": {
      "scale": 2,
      "angleRad": 0,
      "re": 2,
      "im": 0,
      "cyc": {
        "coeffs": [
          2,
          0,
          0
        ],
        "denom": 1,
        "steps": [
          0,
          0
        ]
      },
      "label": "2 (exact)"
    },
    "tiles": [
      {
        "id": "tile_my6px8nh_zhy0p",
        "name": "Shape 1",
        "color": "#FEF3C7",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              2,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              1
            ]
          },
          {
            "coeffs": [
              0,
              2,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              1,
              5
            ]
          },
          {
            "coeffs": [
              1,
              2,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              1,
              5,
              0
            ]
          },
          {
            "coeffs": [
              1,
              2,
              -2
            ],
            "denom": 1,
            "steps": [
              1,
              1,
              5,
              0,
              5
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              2,
              8,
              -4
            ],
            "denom": 5
          },
          "ports": []
        },
        "paths": []
      },
      {
        "id": "tile_my6pxxg5_tx0ft",
        "name": "Shape 1 Copy",
        "color": "#FFE4E6",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              2,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              1
            ]
          },
          {
            "coeffs": [
              0,
              2,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              1,
              5
            ]
          },
          {
            "coeffs": [
              1,
              2,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              1,
              5,
              0
            ]
          },
          {
            "coeffs": [
              1,
              2,
              -2
            ],
            "denom": 1,
            "steps": [
              1,
              1,
              5,
              0,
              5
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              2,
              8,
              -4
            ],
            "denom": 5
          },
          "ports": []
        },
        "paths": []
      }
    ],
    "rules": {
      "tile_my6px8nh_zhy0p": {
        "placements": [
          {
            "uid": "pl_my6pyjzj_9dd11",
            "tileId": "tile_my6px8nh_zhy0p",
            "origin": {
              "coeffs": [
                0,
                4,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                1,
                1
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6pyna5_erk4x",
            "tileId": "tile_my6pxxg5_tx0ft",
            "origin": {
              "coeffs": [
                1,
                2,
                -2
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                1,
                5,
                5
              ]
            },
            "rotation": 3,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my6pyunq_vl08d",
            "tileId": "tile_my6pxxg5_tx0ft",
            "origin": {
              "coeffs": [
                2,
                4,
                -4
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                1,
                1,
                1,
                1,
                5,
                5,
                5,
                5
              ]
            },
            "rotation": 3,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my6pyxnn_un66p",
            "tileId": "tile_my6pxxg5_tx0ft",
            "origin": {
              "coeffs": [
                1,
                2,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                1
              ]
            },
            "rotation": 0,
            "reflected": true,
            "reversePath": false
          }
        ]
      },
      "tile_my6pxxg5_tx0ft": {
        "placements": [
          {
            "uid": "pl_my6pzj8f_1lxqc",
            "tileId": "tile_my6pxxg5_tx0ft",
            "origin": {
              "coeffs": [
                0,
                4,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                1,
                1
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6pzm7x_hqwj4",
            "tileId": "tile_my6px8nh_zhy0p",
            "origin": {
              "coeffs": [
                -1,
                4,
                -2
              ],
              "denom": 1,
              "steps": [
                3,
                1,
                1,
                1,
                1,
                5,
                5
              ]
            },
            "rotation": 0,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my6pzpqd_s60mm",
            "tileId": "tile_my6px8nh_zhy0p",
            "origin": {
              "coeffs": [
                0,
                6,
                -6
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                1,
                1,
                1,
                1,
                5,
                5,
                5,
                5,
                5,
                5
              ]
            },
            "rotation": 3,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my6pzsie_p0hx9",
            "tileId": "tile_my6px8nh_zhy0p",
            "origin": {
              "coeffs": [
                -1,
                4,
                -4
              ],
              "denom": 1,
              "steps": [
                3,
                1,
                1,
                1,
                1,
                5,
                5,
                5,
                5
              ]
            },
            "rotation": 3,
            "reflected": true,
            "reversePath": false
          }
        ]
      }
    },
    "seedPatch": [
      {
        "uid": "pl_my6pzyjs_qf67k",
        "tileId": "tile_my6px8nh_zhy0p",
        "origin": {
          "coeffs": [
            -5,
            0,
            3
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": false,
        "reversePath": false
      }
    ],
    "defaultExplorer": {
      "iterationDepth": 4,
      "curveMode": "tree",
      "offsetWidth": 0.14,
      "bezierSmooth": true,
      "bezierTension": 0.6,
      "showTiles": true,
      "showTree": true,
      "showCurves": true
    }
  },
  "chairSubstitution": {
    "id": "chair-substitution-2",
    "name": "Chair Substitution",
    "description": "Classic L-tromino chair rep-tile substitution in Q(ζ₄) (λ = 2) subdividing each chair into 4 half-scale copies.",
    "n": 2,
    "allowOverhangs": false,
    "inflation": {
      "scale": 2,
      "angleRad": 0,
      "re": 2,
      "im": 0,
      "cyc": {
        "coeffs": [
          2,
          0
        ],
        "denom": 1,
        "steps": [
          0,
          0
        ]
      },
      "label": "2 (exact)"
    },
    "tiles": [
      {
        "id": "tile_my6q3x0t_4jmnm",
        "name": "Shape 1",
        "color": "#FEF3C7",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              2,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              0
            ]
          },
          {
            "coeffs": [
              2,
              1
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1
            ]
          },
          {
            "coeffs": [
              1,
              1
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1,
              2
            ]
          },
          {
            "coeffs": [
              1,
              2
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1,
              2,
              1
            ]
          },
          {
            "coeffs": [
              0,
              2
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1,
              2,
              1,
              2
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              1
            ],
            "denom": 1,
            "steps": [
              0,
              1
            ]
          },
          "ports": []
        },
        "paths": []
      },
      {
        "id": "tile_my6q4grh_nuxr9",
        "name": "Shape 1 Copy",
        "color": "#DBEAFE",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              2,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              0
            ]
          },
          {
            "coeffs": [
              2,
              1
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1
            ]
          },
          {
            "coeffs": [
              1,
              1
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1,
              2
            ]
          },
          {
            "coeffs": [
              1,
              2
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1,
              2,
              1
            ]
          },
          {
            "coeffs": [
              0,
              2
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1,
              2,
              1,
              2
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              1
            ],
            "denom": 1,
            "steps": [
              0,
              1
            ]
          },
          "ports": []
        },
        "paths": []
      },
      {
        "id": "tile_my6q53mt_t5ncn",
        "name": "Shape 1 Copy 2",
        "color": "#D1FAE5",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              2,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              0
            ]
          },
          {
            "coeffs": [
              2,
              1
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1
            ]
          },
          {
            "coeffs": [
              1,
              1
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1,
              2
            ]
          },
          {
            "coeffs": [
              1,
              2
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1,
              2,
              1
            ]
          },
          {
            "coeffs": [
              0,
              2
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              1,
              2,
              1,
              2
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              1
            ],
            "denom": 1,
            "steps": [
              0,
              1
            ]
          },
          "ports": []
        },
        "paths": []
      }
    ],
    "rules": {
      "tile_my6q3x0t_4jmnm": {
        "placements": [
          {
            "uid": "pl_my6q5gr8_p8r1j",
            "tileId": "tile_my6q3x0t_4jmnm",
            "origin": {
              "coeffs": [
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6q5j5d_kwy5j",
            "tileId": "tile_my6q4grh_nuxr9",
            "origin": {
              "coeffs": [
                1,
                1
              ],
              "denom": 1,
              "steps": [
                0,
                1
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6q5ltx_vpiuu",
            "tileId": "tile_my6q53mt_t5ncn",
            "origin": {
              "coeffs": [
                0,
                4
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                1,
                1
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6q5pwh_9ihp0",
            "tileId": "tile_my6q53mt_t5ncn",
            "origin": {
              "coeffs": [
                4,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                0,
                0
              ]
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my6q4grh_nuxr9": {
        "placements": [
          {
            "uid": "pl_my6q5xyd_hmk0u",
            "tileId": "tile_my6q3x0t_4jmnm",
            "origin": {
              "coeffs": [
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6q5xyd_b8q2h",
            "tileId": "tile_my6q4grh_nuxr9",
            "origin": {
              "coeffs": [
                1,
                1
              ],
              "denom": 1,
              "steps": [
                0,
                1
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6q5xyd_7efit",
            "tileId": "tile_my6q53mt_t5ncn",
            "origin": {
              "coeffs": [
                0,
                4
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                1,
                1
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6q5xyd_gr2ih",
            "tileId": "tile_my6q53mt_t5ncn",
            "origin": {
              "coeffs": [
                4,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                0,
                0
              ]
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my6q53mt_t5ncn": {
        "placements": [
          {
            "uid": "pl_my6q5z1h_drpzd",
            "tileId": "tile_my6q3x0t_4jmnm",
            "origin": {
              "coeffs": [
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6q5z1h_2ch76",
            "tileId": "tile_my6q4grh_nuxr9",
            "origin": {
              "coeffs": [
                1,
                1
              ],
              "denom": 1,
              "steps": [
                0,
                1
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6q5z1h_e4w3t",
            "tileId": "tile_my6q53mt_t5ncn",
            "origin": {
              "coeffs": [
                0,
                4
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                1,
                1
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6q5z1h_sxs0a",
            "tileId": "tile_my6q53mt_t5ncn",
            "origin": {
              "coeffs": [
                4,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                0,
                0
              ]
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          }
        ]
      }
    },
    "seedPatch": [
      {
        "uid": "pl_my6q62xs_6howh",
        "tileId": "tile_my6q3x0t_4jmnm",
        "origin": {
          "coeffs": [
            -5,
            0
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": false,
        "reversePath": false
      }
    ],
    "defaultExplorer": {
      "iterationDepth": 3,
      "curveMode": "tree",
      "offsetWidth": 0.14,
      "bezierSmooth": true,
      "bezierTension": 0.6,
      "showTiles": true,
      "showTree": true,
      "showCurves": true
    }
  },
  "pinwheel13Substitution": {
    "id": "pinwheel-1-3-substitution-4",
    "name": "Pinwheel (1:3) Substitution",
    "description": "Slow-growth right-triangle substitution with exact λ = √2 inflation across 3 tile states.",
    "n": 4,
    "allowOverhangs": false,
    "inflation": {
      "scale": 1.414213562373095,
      "angleRad": -7.850462293418876e-17,
      "re": 1.414213562373095,
      "im": -1.1102230246251565e-16,
      "cyc": {
        "coeffs": [
          0,
          1,
          0,
          -1
        ],
        "denom": 1
      },
      "label": "√2 ≈ 1.4142 (exact)"
    },
    "tiles": [
      {
        "id": "tile_1",
        "name": "Base Shape 1",
        "color": "#DBEAFE",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              1,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              2,
              0,
              1,
              0
            ],
            "denom": 3
          },
          "ports": []
        },
        "paths": []
      },
      {
        "id": "tile_my6q9zx0_j7nd6",
        "name": "Shape 1",
        "color": "#FEF3C7",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              2,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2,
              0,
              6
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              3,
              0,
              1,
              0
            ],
            "denom": 3
          },
          "ports": []
        },
        "paths": []
      },
      {
        "id": "tile_my6qbawk_359y8",
        "name": "Shape 2",
        "color": "#D1FAE5",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              2,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              0
            ]
          },
          {
            "coeffs": [
              2,
              0,
              2,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              0,
              2,
              2
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              4,
              0,
              2,
              0
            ],
            "denom": 3
          },
          "ports": []
        },
        "paths": []
      }
    ],
    "rules": {
      "tile_1": {
        "placements": [
          {
            "uid": "pl_my6qbwh4_495ra",
            "tileId": "tile_my6q9zx0_j7nd6",
            "origin": {
              "coeffs": [
                0,
                2,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                1
              ]
            },
            "rotation": 5,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my6q9zx0_j7nd6": {
        "placements": [
          {
            "uid": "pl_my6qcfj9_g1cjn",
            "tileId": "tile_my6qbawk_359y8",
            "origin": {
              "coeffs": [
                0,
                2,
                0,
                -2
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                7,
                7
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my6qbawk_359y8": {
        "placements": [
          {
            "uid": "pl_my6qcl6t_q5rk3",
            "tileId": "tile_my6qbawk_359y8",
            "origin": {
              "coeffs": [
                0,
                4,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                1,
                1
              ]
            },
            "rotation": 5,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6qcxg5_4z1te",
            "tileId": "tile_1",
            "origin": {
              "coeffs": [
                0,
                1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                1,
                7
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6qdbg8_bj32w",
            "tileId": "tile_1",
            "origin": {
              "coeffs": [
                0,
                2,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                1
              ]
            },
            "rotation": 5,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6qdg27_pg8xu",
            "tileId": "tile_1",
            "origin": {
              "coeffs": [
                0,
                1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                1,
                7
              ]
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6qdg27_2qihg",
            "tileId": "tile_1",
            "origin": {
              "coeffs": [
                0,
                2,
                0,
                -2
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                7,
                7
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          }
        ]
      }
    },
    "seedPatch": [
      {
        "uid": "seed_0",
        "tileId": "tile_1",
        "origin": {
          "coeffs": [
            -1,
            0,
            2,
            0
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": false,
        "reversePath": false
      },
      {
        "uid": "pl_my6qfqbg_d1ykx",
        "tileId": "tile_1",
        "origin": {
          "coeffs": [
            7,
            0,
            10,
            0
          ],
          "denom": 8
        },
        "rotation": 4,
        "reflected": false,
        "reversePath": false
      }
    ],
    "defaultExplorer": {
      "iterationDepth": 8,
      "curveMode": "tree",
      "offsetWidth": 0.14,
      "bezierSmooth": true,
      "bezierTension": 0.6,
      "showTiles": true,
      "showTree": true,
      "showCurves": true
    }
  },
  "ammannBeenkerSubstitution": {
    "id": "ammann-beenker-substitution-4",
    "name": "Ammann–Beenker Substitution",
    "description": "Quasiperiodic square & 45° rhomb substitution (λ = 1 + √2, D₈ local symmetry) with automatic overhanging-tile merging.",
    "n": 4,
    "allowOverhangs": true,
    "inflation": {
      "scale": 2.414213562373095,
      "angleRad": -4.5986943405861856e-17,
      "re": 2.414213562373095,
      "im": -1.1102230246251565e-16,
      "cyc": {
        "coeffs": [
          1,
          1,
          0,
          -1
        ],
        "denom": 1
      },
      "label": "1 + √2 ≈ 2.4142 (exact)"
    },
    "tiles": [
      {
        "id": "tile_my6ovjzu_mgj6e",
        "name": "Shape 1",
        "color": "#FEF3C7",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1
            ]
          },
          {
            "coeffs": [
              1,
              1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              0
            ]
          },
          {
            "coeffs": [
              1,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              0,
              5
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              1,
              0,
              0
            ],
            "denom": 2
          },
          "ports": []
        },
        "paths": []
      },
      {
        "id": "tile_my6ovu7t_b6r83",
        "name": "Shape 2",
        "color": "#DBEAFE",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              1,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              0
            ]
          },
          {
            "coeffs": [
              1,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2
            ]
          },
          {
            "coeffs": [
              0,
              0,
              1,
              0
            ],
            "denom": 1,
            "steps": [
              0,
              2,
              4
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              1,
              0,
              1,
              0
            ],
            "denom": 2
          },
          "ports": []
        },
        "paths": []
      }
    ],
    "rules": {
      "tile_my6ovjzu_mgj6e": {
        "placements": [
          {
            "uid": "pl_my6owgut_ibn14",
            "tileId": "tile_my6ovjzu_mgj6e",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6owko5_roeg8",
            "tileId": "tile_my6ovjzu_mgj6e",
            "origin": {
              "coeffs": [
                1,
                1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                7
              ]
            },
            "rotation": 2,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6owp0t_jajfb",
            "tileId": "tile_my6ovjzu_mgj6e",
            "origin": {
              "coeffs": [
                1,
                1,
                1,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                2,
                7
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6ox5sh_588lp",
            "tileId": "tile_my6ovu7t_b6r83",
            "origin": {
              "coeffs": [
                1,
                1,
                1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                2
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6oxftt_3u84r",
            "tileId": "tile_my6ovu7t_b6r83",
            "origin": {
              "coeffs": [
                1,
                1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                7
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6oxm3o_bhioh",
            "tileId": "tile_my6ovu7t_b6r83",
            "origin": {
              "coeffs": [
                1,
                1,
                1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                2
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6oxokj_sjlyq",
            "tileId": "tile_my6ovu7t_b6r83",
            "origin": {
              "coeffs": [
                1,
                1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                7
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my6ovu7t_b6r83": {
        "placements": [
          {
            "uid": "pl_my6oye8k_fo7e7",
            "tileId": "tile_my6ovjzu_mgj6e",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6oyh55_h6k9h",
            "tileId": "tile_my6ovjzu_mgj6e",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6oymii_q8mnb",
            "tileId": "tile_my6ovu7t_b6r83",
            "origin": {
              "coeffs": [
                1,
                1,
                1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                2
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6oyxgo_hr1j4",
            "tileId": "tile_my6ovjzu_mgj6e",
            "origin": {
              "coeffs": [
                1,
                1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                7
              ]
            },
            "rotation": 2,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6oz3bs_kndi9",
            "tileId": "tile_my6ovjzu_mgj6e",
            "origin": {
              "coeffs": [
                0,
                1,
                1,
                1
              ],
              "denom": 1,
              "steps": [
                1,
                2,
                3
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6ozfpf_a1rrw",
            "tileId": "tile_my6ovu7t_b6r83",
            "origin": {
              "coeffs": [
                0,
                1,
                1,
                1
              ],
              "denom": 1,
              "steps": [
                1,
                2,
                3
              ]
            },
            "rotation": 5,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6ozjns_8sgan",
            "tileId": "tile_my6ovu7t_b6r83",
            "origin": {
              "coeffs": [
                1,
                1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                7
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6oztod_im3yd",
            "tileId": "tile_my6ovu7t_b6r83",
            "origin": {
              "coeffs": [
                1,
                2,
                1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                1,
                2
              ]
            },
            "rotation": 5,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6ozvz3_zkg53",
            "tileId": "tile_my6ovu7t_b6r83",
            "origin": {
              "coeffs": [
                1,
                2,
                1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                1,
                2
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          }
        ]
      }
    },
    "seedPatch": [
      {
        "uid": "pl_my6p9bzo_idrrq",
        "tileId": "tile_my6ovu7t_b6r83",
        "origin": {
          "coeffs": [
            4,
            0,
            12,
            0
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": false,
        "reversePath": false
      }
    ],
    "defaultExplorer": {
      "iterationDepth": 3,
      "curveMode": "tree",
      "offsetWidth": 0.14,
      "bezierSmooth": true,
      "bezierTension": 0.6,
      "showTiles": true,
      "showTree": true,
      "showCurves": true
    }
  },
  "socolarBirdsBeesSubstitution": {
    "id": "socolar-birds-bees-substitution-5",
    "name": "Socolar Birds & Bees Substitution",
    "description": "5-fold quasiperiodic substitution (λ = φ², D₁₀ local symmetry) where empty-rule filler tiles drop cleanly on each iteration.",
    "n": 5,
    "allowOverhangs": false,
    "inflation": {
      "scale": 2.618033988749895,
      "angleRad": -4.240674603140983e-17,
      "re": 2.618033988749895,
      "im": -1.1102230246251565e-16,
      "cyc": {
        "coeffs": [
          2,
          0,
          1,
          -1,
          0
        ],
        "denom": 1,
        "steps": [
          0,
          0,
          2,
          8
        ]
      },
      "label": "φ² ≈ 2.6180 (exact)"
    },
    "tiles": [
      {
        "id": "tile_my6qvzjv_bixcy",
        "name": "Shape 1",
        "color": "#FEF3C7",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1
            ]
          },
          {
            "coeffs": [
              1,
              1,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1,
              0
            ]
          },
          {
            "coeffs": [
              1,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              0,
              9
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              2,
              3,
              0,
              0,
              -1
            ],
            "denom": 4
          },
          "ports": []
        },
        "paths": []
      },
      {
        "id": "tile_my6qwa1w_940lj",
        "name": "Shape 2",
        "color": "#FFE4E6",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              1,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              0,
              9
            ]
          },
          {
            "coeffs": [
              1,
              1,
              0,
              -1,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              0,
              9,
              8
            ]
          },
          {
            "coeffs": [
              0,
              0,
              -1,
              -1,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              0,
              9,
              8,
              6,
              7,
              5
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              2,
              2,
              -1,
              -2,
              -3
            ],
            "denom": 4
          },
          "ports": []
        },
        "paths": []
      },
      {
        "id": "tile_my6qxd5f_eq40z",
        "name": "Shape 2 Copy",
        "color": "#D1FAE5",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              1,
              1,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              0,
              9
            ]
          },
          {
            "coeffs": [
              1,
              1,
              0,
              -1,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              0,
              9,
              8
            ]
          },
          {
            "coeffs": [
              0,
              0,
              -1,
              -1,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              0,
              9,
              8,
              6,
              7,
              5
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              2,
              2,
              -1,
              -2,
              -3
            ],
            "denom": 4
          },
          "ports": []
        },
        "paths": []
      }
    ],
    "rules": {
      "tile_my6qvzjv_bixcy": {
        "placements": []
      },
      "tile_my6qwa1w_940lj": {
        "placements": [
          {
            "uid": "pl_my6qxxq4_c6vam",
            "tileId": "tile_my6qxd5f_eq40z",
            "origin": {
              "coeffs": [
                3,
                2,
                0,
                -2,
                -3
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                0,
                1,
                1,
                8,
                8,
                9,
                9,
                9
              ]
            },
            "rotation": 5,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6qy5lg_6oupf",
            "tileId": "tile_my6qwa1w_940lj",
            "origin": {
              "coeffs": [
                1,
                0,
                0,
                -1,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                8,
                9
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6qyfzn_kxxqn",
            "tileId": "tile_my6qxd5f_eq40z",
            "origin": {
              "coeffs": [
                0,
                -1,
                -2,
                -2,
                -1
              ],
              "denom": 1,
              "steps": [
                6,
                7,
                7,
                8,
                8,
                9
              ]
            },
            "rotation": 1,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6qykv4_8cbpq",
            "tileId": "tile_my6qxd5f_eq40z",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 9,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6qys2z_6si7e",
            "tileId": "tile_my6qwa1w_940lj",
            "origin": {
              "coeffs": [
                0,
                -1,
                -1,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                6,
                7,
                8
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6qytuw_zfc5c",
            "tileId": "tile_my6qvzjv_bixcy",
            "origin": {
              "coeffs": [
                1,
                0,
                -1,
                -2,
                -2
              ],
              "denom": 1,
              "steps": [
                0,
                7,
                8,
                8,
                9,
                9
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          }
        ]
      },
      "tile_my6qxd5f_eq40z": {
        "placements": [
          {
            "uid": "pl_my6r0fdp_2xtql",
            "tileId": "tile_my6qwa1w_940lj",
            "origin": {
              "coeffs": [
                3,
                2,
                0,
                -2,
                -3
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                0,
                1,
                1,
                8,
                8,
                9,
                9,
                9
              ]
            },
            "rotation": 5,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6r0ix0_pksps",
            "tileId": "tile_my6qxd5f_eq40z",
            "origin": {
              "coeffs": [
                1,
                0,
                0,
                -1,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                8,
                9
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6r0qpq_f4pta",
            "tileId": "tile_my6qxd5f_eq40z",
            "origin": {
              "coeffs": [
                3,
                1,
                -1,
                -3,
                -3
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                0,
                1,
                7,
                8,
                8,
                8,
                9,
                9,
                9
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6r0vqj_4eeg9",
            "tileId": "tile_my6qxd5f_eq40z",
            "origin": {
              "coeffs": [
                2,
                3,
                0,
                0,
                -3
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                1,
                1,
                1,
                9,
                9,
                9
              ]
            },
            "rotation": 6,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6r16w2_c581q",
            "tileId": "tile_my6qwa1w_940lj",
            "origin": {
              "coeffs": [
                1,
                3,
                0,
                1,
                -2
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                1,
                1,
                3,
                9,
                9
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6r1aee_2nwgc",
            "tileId": "tile_my6qwa1w_940lj",
            "origin": {
              "coeffs": [
                2,
                0,
                -2,
                -3,
                -3
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                7,
                7,
                8,
                8,
                8,
                9,
                9,
                9
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6r1dh5_ji4an",
            "tileId": "tile_my6qxd5f_eq40z",
            "origin": {
              "coeffs": [
                1,
                -1,
                -2,
                -3,
                -2
              ],
              "denom": 1,
              "steps": [
                0,
                6,
                7,
                7,
                8,
                8,
                8,
                9,
                9
              ]
            },
            "rotation": 2,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6r1i69_he47c",
            "tileId": "tile_my6qxd5f_eq40z",
            "origin": {
              "coeffs": [
                0,
                2,
                0,
                1,
                -1
              ],
              "denom": 1,
              "steps": [
                1,
                1,
                3,
                9
              ]
            },
            "rotation": 8,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6r1lbn_lef0l",
            "tileId": "tile_my6qvzjv_bixcy",
            "origin": {
              "coeffs": [
                1,
                0,
                0,
                -1,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                8,
                9
              ]
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my6r1pqk_ieab3",
            "tileId": "tile_my6qvzjv_bixcy",
            "origin": {
              "coeffs": [
                2,
                1,
                0,
                -2,
                -2
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                1,
                8,
                8,
                9,
                9
              ]
            },
            "rotation": 6,
            "reflected": false,
            "reversePath": false
          }
        ]
      }
    },
    "seedPatch": [
      {
        "uid": "pl_my6r2dtw_jmnxn",
        "tileId": "tile_my6qxd5f_eq40z",
        "origin": {
          "coeffs": [
            -7,
            0,
            0,
            -3,
            0
          ],
          "denom": 8
        },
        "rotation": 2,
        "reflected": false,
        "reversePath": false
      }
    ],
    "defaultExplorer": {
      "iterationDepth": 3,
      "curveMode": "tree",
      "offsetWidth": 0.14,
      "bezierSmooth": true,
      "bezierTension": 0.6,
      "showTiles": true,
      "showTree": true,
      "showCurves": true
    }
  },
  "danzer7FoldSubstitution": {
    "id": "danzer-7-fold-substitution-7",
    "name": "Danzer 7-Fold Substitution",
    "description": "Danzer three-triangle aperiodic substitution in Q(ζ₁₄) (λ ≈ 2.8019) featuring local 14-fold (D₁₄) rotational rosettes.",
    "n": 7,
    "allowOverhangs": false,
    "inflation": {
      "scale": 2.801937735804838,
      "angleRad": -3.9623400992750907e-17,
      "re": 2.801937735804838,
      "im": -1.1102230246251565e-16,
      "cyc": {
        "coeffs": [
          1,
          1,
          0,
          0,
          0,
          0,
          -1
        ],
        "denom": 1
      },
      "label": "2.8019 (exact)"
    },
    "tiles": [
      {
        "id": "tile_my0ouytl_pesmp",
        "name": "Shape 1",
        "color": "#FEF3C7",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              0,
              0,
              1,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              3
            ]
          },
          {
            "coeffs": [
              0,
              0,
              0,
              1,
              -1,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              3,
              11
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              0,
              0,
              0,
              2,
              -1,
              0,
              0
            ],
            "denom": 3
          },
          "ports": []
        },
        "paths": []
      },
      {
        "id": "tile_my0ovite_n2hq6",
        "name": "Shape 2",
        "color": "#FEF3C7",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              0,
              1,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              2
            ]
          },
          {
            "coeffs": [
              0,
              0,
              1,
              0,
              0,
              -1,
              0
            ],
            "denom": 1,
            "steps": [
              2,
              12
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              0,
              0,
              2,
              0,
              0,
              -1,
              0
            ],
            "denom": 3
          },
          "ports": []
        },
        "paths": []
      },
      {
        "id": "tile_my0ovvm9_ldvzy",
        "name": "Shape 3",
        "color": "#D1FAE5",
        "kind": "polygon",
        "baseIndex": 0,
        "showOrientationMark": true,
        "vertices": [
          {
            "coeffs": [
              0,
              0,
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": []
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              0,
              0,
              0
            ],
            "denom": 1,
            "steps": [
              1
            ]
          },
          {
            "coeffs": [
              0,
              1,
              0,
              0,
              0,
              0,
              -1
            ],
            "denom": 1,
            "steps": [
              1,
              13
            ]
          }
        ],
        "tree": {
          "center": {
            "coeffs": [
              0,
              2,
              0,
              0,
              0,
              0,
              -1
            ],
            "denom": 3
          },
          "ports": []
        },
        "paths": []
      }
    ],
    "rules": {
      "tile_my0ouytl_pesmp": {
        "placements": [
          {
            "uid": "pl_my0owffm_jd578",
            "tileId": "tile_my0ouytl_pesmp",
            "origin": {
              "coeffs": [
                0,
                0,
                1,
                1,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                2,
                3
              ]
            },
            "rotation": 7,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my0ox5si_k6lr5",
            "tileId": "tile_my0ouytl_pesmp",
            "origin": {
              "coeffs": [
                0,
                0,
                1,
                1,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                2,
                3
              ]
            },
            "rotation": 7,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my0oxo83_zwkoy",
            "tileId": "tile_my0ovite_n2hq6",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my0oxwtv_81chw",
            "tileId": "tile_my0ovvm9_ldvzy",
            "origin": {
              "coeffs": [
                0,
                0,
                1,
                0,
                1,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                2,
                4
              ]
            },
            "rotation": 10,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my0oy3km_xnksm",
            "tileId": "tile_my0ovvm9_ldvzy",
            "origin": {
              "coeffs": [
                0,
                0,
                1,
                1,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                2,
                3
              ]
            },
            "rotation": 11,
            "reflected": true,
            "reversePath": false
          }
        ]
      },
      "tile_my0ovite_n2hq6": {
        "placements": [
          {
            "uid": "pl_my0ozi7p_6c6vs",
            "tileId": "tile_my0ovite_n2hq6",
            "origin": {
              "coeffs": [
                0,
                0,
                0,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": []
            },
            "rotation": 0,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my0ozpr9_5qi9l",
            "tileId": "tile_my0ovite_n2hq6",
            "origin": {
              "coeffs": [
                0,
                0,
                1,
                0,
                0,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                2,
                12
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my0oztt0_ljkav",
            "tileId": "tile_my0ovite_n2hq6",
            "origin": {
              "coeffs": [
                0,
                0,
                1,
                0,
                0,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                2,
                12
              ]
            },
            "rotation": 3,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my0p03xn_dfbmj",
            "tileId": "tile_my0ovite_n2hq6",
            "origin": {
              "coeffs": [
                0,
                1,
                0,
                1,
                -1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                1,
                3,
                11,
                13
              ]
            },
            "rotation": 4,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my0p0ewk_wum0g",
            "tileId": "tile_my0ovite_n2hq6",
            "origin": {
              "coeffs": [
                0,
                1,
                1,
                1,
                -1,
                -1,
                -1
              ],
              "denom": 1,
              "steps": [
                1,
                2,
                3,
                11,
                12,
                13
              ]
            },
            "rotation": 7,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my0p0o5l_zygyd",
            "tileId": "tile_my0ouytl_pesmp",
            "origin": {
              "coeffs": [
                0,
                1,
                0,
                1,
                -1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                1,
                3,
                11,
                13
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my0p123g_4spd4",
            "tileId": "tile_my0ovvm9_ldvzy",
            "origin": {
              "coeffs": [
                0,
                1,
                1,
                0,
                0,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                1,
                2,
                12
              ]
            },
            "rotation": 4,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my0p19wv_tfpuu",
            "tileId": "tile_my0ovvm9_ldvzy",
            "origin": {
              "coeffs": [
                0,
                1,
                1,
                1,
                -1,
                0,
                -1
              ],
              "denom": 1,
              "steps": [
                1,
                2,
                3,
                11,
                13
              ]
            },
            "rotation": 5,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my0p1ehk_6opv5",
            "tileId": "tile_my0ovvm9_ldvzy",
            "origin": {
              "coeffs": [
                0,
                0,
                1,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                2
              ]
            },
            "rotation": 2,
            "reflected": true,
            "reversePath": false
          }
        ]
      },
      "tile_my0ovvm9_ldvzy": {
        "placements": [
          {
            "uid": "pl_my0p2bfq_vn4df",
            "tileId": "tile_my0ouytl_pesmp",
            "origin": {
              "coeffs": [
                1,
                1,
                1,
                0,
                0,
                -1,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                2,
                12,
                13
              ]
            },
            "rotation": 3,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my0p2bfq_5d3a7",
            "tileId": "tile_my0ouytl_pesmp",
            "origin": {
              "coeffs": [
                1,
                1,
                1,
                0,
                0,
                -1,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                2,
                12,
                13
              ]
            },
            "rotation": 3,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my0p2bfq_op6uq",
            "tileId": "tile_my0ovite_n2hq6",
            "origin": {
              "coeffs": [
                1,
                1,
                1,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                2
              ]
            },
            "rotation": 10,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my0p2bfq_xxg6s",
            "tileId": "tile_my0ovvm9_ldvzy",
            "origin": {
              "coeffs": [
                2,
                1,
                1,
                0,
                0,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                0,
                1,
                2,
                12
              ]
            },
            "rotation": 6,
            "reflected": false,
            "reversePath": false
          },
          {
            "uid": "pl_my0p2bfq_4h6ff",
            "tileId": "tile_my0ovvm9_ldvzy",
            "origin": {
              "coeffs": [
                1,
                1,
                1,
                0,
                0,
                -1,
                -1
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                2,
                12,
                13
              ]
            },
            "rotation": 7,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my0p2zai_mp9pl",
            "tileId": "tile_my0ovite_n2hq6",
            "origin": {
              "coeffs": [
                1,
                1,
                1,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                1,
                2
              ]
            },
            "rotation": 10,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my0p36ow_plmx1",
            "tileId": "tile_my0ovite_n2hq6",
            "origin": {
              "coeffs": [
                1,
                0,
                1,
                0,
                0,
                -1,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                2,
                12
              ]
            },
            "rotation": 7,
            "reflected": true,
            "reversePath": false
          },
          {
            "uid": "pl_my0p3euy_ntzkk",
            "tileId": "tile_my0ovvm9_ldvzy",
            "origin": {
              "coeffs": [
                1,
                0,
                1,
                0,
                0,
                0,
                0
              ],
              "denom": 1,
              "steps": [
                0,
                2
              ]
            },
            "rotation": 8,
            "reflected": false,
            "reversePath": false
          }
        ]
      }
    },
    "seedPatch": [
      {
        "uid": "pl_my0p3vhx_dbq06",
        "tileId": "tile_my0ouytl_pesmp",
        "origin": {
          "coeffs": [
            2,
            0,
            0,
            0,
            4,
            0,
            0
          ],
          "denom": 8
        },
        "rotation": 0,
        "reflected": false,
        "reversePath": false
      }
    ],
    "defaultExplorer": {
      "iterationDepth": 3,
      "curveMode": "tree",
      "offsetWidth": 0.14,
      "bezierSmooth": true,
      "bezierTension": 0.6,
      "showTiles": true,
      "showTree": true,
      "showCurves": true
    }
  }
};

function clonePreset(key) {
  return JSON.parse(JSON.stringify(USER_PRESET_TEMPLATES[key]));
}

export const createPenroseKiteDartCurvePreset = () => clonePreset("penroseKiteDartCurve");
export const createPautzeCurvePreset = () => clonePreset("pautzeCurve");
export const createPeanoCurvePreset = () => clonePreset("peanoCurve");
export const createSierpinskiCurvePreset = () => clonePreset("sierpinskiCurve");
export const createSphinxSubstitutionPreset = () => clonePreset("sphinxSubstitution");
export const createChairSubstitutionPreset = () => clonePreset("chairSubstitution");
export const createPinwheel13SubstitutionPreset = () => clonePreset("pinwheel13Substitution");
export const createAmmannBeenkerSubstitutionPreset = () => clonePreset("ammannBeenkerSubstitution");
export const createSocolarBirdsBeesSubstitutionPreset = () => clonePreset("socolarBirdsBeesSubstitution");
export const createDanzer7FoldSubstitutionPreset = () => clonePreset("danzer7FoldSubstitution");
