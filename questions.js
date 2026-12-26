window.QUIZ_DATA = {
  "meta": {
    "title": "Python 程序设计",
    "subtitle": "示例题库 · 纯前端演示"
  },
  "types": [
    {
      "key": "choice",
      "name": "单项选择题",
      "short": "单选",
      "desc": "概念与代码输出"
    },
    {
      "key": "tf",
      "name": "判断题",
      "short": "判断",
      "desc": "易错细节辨析"
    },
    {
      "key": "short",
      "name": "简答题",
      "short": "简答",
      "desc": "对照参考答案自评"
    },
    {
      "key": "completion",
      "name": "程序补充题",
      "short": "补全",
      "desc": "补全代码空白"
    },
    {
      "key": "coding",
      "name": "编程题",
      "short": "编程",
      "desc": "写出完整程序"
    }
  ],
  "questions": [
    {
      "id": "c1",
      "type": "choice",
      "number": 1,
      "stem": "已知字符串 `s = \"Python\"`，表达式 `s[1:4]` 的值是（ ）。",
      "options": [
        "`\"yth\"`",
        "`\"ytho\"`",
        "`\"Pyt\"`",
        "`\"tho\"`"
      ],
      "answer": 0
    },
    {
      "id": "c2",
      "type": "choice",
      "number": 2,
      "stem": "列表推导式 `[x * x for x in range(3)]` 的结果是（ ）。",
      "options": [
        "`[0, 1, 4]`",
        "`[1, 4, 9]`",
        "`[0, 1, 2]`",
        "`[0, 2, 4]`"
      ],
      "answer": 0
    },
    {
      "id": "t1",
      "type": "tf",
      "number": 3,
      "stem": "集合（Set）中的元素是无序且唯一的，不能通过下标索引访问。",
      "answer": true
    },
    {
      "id": "t2",
      "type": "tf",
      "number": 4,
      "stem": "列表的 `sort()` 方法会返回一个排序后的新列表，而原列表保持不变。",
      "answer": false
    },
    {
      "id": "s1",
      "type": "short",
      "number": 5,
      "stem": "简述 Python 中可变数据类型与不可变数据类型的区别，并各举两例。",
      "answer": "1. 可变类型：值可原地修改，内存地址不变。如 `list`、`dict`、`set`。\n2. 不可变类型：值不可修改，修改会创建新对象。如 `int`、`str`、`tuple`。"
    },
    {
      "id": "f1",
      "type": "completion",
      "number": 6,
      "title": "计算 1 到 n 之间所有偶数之和。",
      "prompt": "补全代码中的 4 处空白。",
      "code": [
        "def sum_even(n):",
        "    total = {{1}}",
        "    for i in range(1, {{2}}):",
        "        if i % 2 {{3}} 0:",
        "            total += {{4}}",
        "    return total"
      ],
      "accept": [
        [
          "0"
        ],
        [
          "n+1"
        ],
        [
          "=="
        ],
        [
          "i"
        ]
      ],
      "swapGroups": [],
      "reference": [
        "0",
        "n + 1",
        "==",
        "i"
      ],
      "referenceNote": "range 上界不包含右端点，因此需要写 n + 1。"
    },
    {
      "id": "p1",
      "type": "coding",
      "number": 7,
      "title": "统计字符串中的字母与数字个数",
      "stem": "编写函数 `count_chars(s)`，统计给定字符串 `s` 中的英文字母和数字个数，并以元组 `(letters, digits)` 返回。",
      "answer": "def count_chars(s):\n    letters = 0\n    digits = 0\n    for ch in s:\n        if (\"a\" <= ch <= \"z\") or (\"A\" <= ch <= \"Z\"):\n            letters += 1\n        elif \"0\" <= ch <= \"9\":\n            digits += 1\n    return letters, digits"
    }
  ]
};
