# Can the lint check pass while shipping is still wrong?

This five-minute beginner exercise uses Python 3 and [uv](https://docs.astral.sh/uv/).
Standard shipping takes **5 days** and express takes **2 days**.

Run these commands separately from the repository root. Both should exit with status 1.
The `.txt` suffix keeps the exercise out of normal Python file discovery.

```sh
uvx ruff@0.17.7 check --isolated --select F601 --extension txt:python --output-format github docs/examples/ruff-shipping.py.txt
uv run --no-project python docs/examples/ruff-shipping.py.txt
```

## Read the evidence

Ruff's local GitHub output points to the [second key](ruff-shipping.py.txt#L3):

```text
docs/examples/ruff-shipping.py.txt:3:5: F601 Dictionary key literal `"standard"` repeated
  help: Remove repeated key literal `"standard"`
```

The `::error` command has an absolute `file` field. The [case JSON](ruff-case.json)
uses the relative path from the message. There is no hosted run.

Download the case and open [My investigation](https://brunnojob.github.io/ForgeLabs/?lang=en&case=own).
Select **JSON report or case**, choose the file and select **Add evidence**.
Expand **Sources and analysis limits** for the columns.

Python reports `{'standard': 2}`. The second value replaced the first.
[Ruff F601](https://docs.astral.sh/ruff/rules/multi-value-repeated-key-literal/)
identifies the duplicate. How would you check which key the author intended?

<details>
<summary>Try two fixes</summary>

1. Delete either entry and rerun both commands. Ruff exits with 0, but the
   Python check still exits with 1. Neither choice gives customers an express option.
2. Restore both entries. On line 3, change only `"standard": 2` to `"express": 2`.
   Rerun both commands. Both exit with 0 and Python prints
   `Standard: 5 days. Express: 2 days.`

</details>
