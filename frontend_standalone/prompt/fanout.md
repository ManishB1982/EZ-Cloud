
Step 3: Fanout Array Selection

Currently, the fanout array does not display individual JSON array elements for selection. Instead, it shows a summary like "Object{ 4 keys }".

**Example Data:**

```
[
  {
    "id": 1,
    "name": "Sample Item 1",
    "active": true,
    "created_at": "2025-08-22T10:00:00Z",
    "description": "This is the first dummy object.",
    "tags": ["alpha", "beta", "gamma"],
    "values": [10, 20, 30],
    "data": "{\"id\":1,\"name\":\"Sample Item 1\",\"active\":true,\"created_at\":\"2025-08-22T10:00:00Z\",\"description\":\"This is the first dummy object.\",\"tags\":[\"alpha\",\"beta\",\"gamma\"],\"values\":[10,20,30]}"
  },
  // ... more items ...
]
```

**Desired UI Behavior:**

- The array should be displayed in a hierarchical tree structure, showing parent-child relationships.
- Each attribute name must be visible in the tree.
- For the above data, the UI should look like:

```
$
|_tags
|_values
|_data
    |_values   # If 'data' (stringified JSON) is selected, parse and show its tree structure. If not selected, do not show its children.
```

**Dynamic Fanout:**

When the Stringify JSON element is selected, the fanout tree should refresh to include or exclude parsed children from the stringified JSON. If not selected, those attributes should remain hidden.