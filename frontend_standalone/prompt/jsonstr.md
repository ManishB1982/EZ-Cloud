on step 3, The stringify Json attribute is appearing multiple times if a Json array object which has same attribute name in array elements. It should show unique Json path.

For Data : [
  {
    "id": 1,
    "name": "Sample Item 1",
    "active": true,
    "created_at": "2025-08-22T10:00:00Z",
    "description": "This is the first dummy object.",
    "tags": ["alpha", "beta", "gamma"],
    "values": [10, 20, 30],
    "data": "{\"id\":1,\"name\":\"Sample Item 1\",\"active\":true,\"created_at\":\"2025-08-22T10:00:00Z\",\"description\":\"This is the first dummy object.\",\"tags\":[\"alpha\",\"beta\",\"gamma\"],\"values\":[10,20,30]}"
  }, {
    "id": 1,
    "name": "Sample Item 1",
    "active": true,
    "created_at": "2025-08-22T10:00:00Z",
    "description": "This is the first dummy object.",
    "tags": ["alpha", "beta", "gamma"],
    "values": [10, 20, 30],
    "data": "{\"id\":1,\"name\":\"Sample Item 1\",\"active\":true,\"created_at\":\"2025-08-22T10:00:00Z\",\"description\":\"This is the first dummy object.\",\"tags\":[\"alpha\",\"beta\",\"gamma\"],\"values\":[10,20,30]}"
  }, {
    "id": 1,
    "name": "Sample Item 1",
    "active": true,
    "created_at": "2025-08-22T10:00:00Z",
    "description": "This is the first dummy object.",
    "tags": ["alpha", "beta", "gamma"],
    "values": [10, 20, 30],
    "data": "{\"id\":1,\"name\":\"Sample Item 1\",\"active\":true,\"created_at\":\"2025-08-22T10:00:00Z\",\"description\":\"This is the first dummy object.\",\"tags\":[\"alpha\",\"beta\",\"gamma\"],\"values\":[10,20,30]}"
  }
]

The stringify Json data attribute should be shown once as $.data not multiple times. Show only unique paths.