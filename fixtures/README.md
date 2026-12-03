# Fixtures

Every person, company, address and key here is **invented**. Only reserved example domains are used (example.com, example.org, example.net).

Shapes follow the official documentation (source URLs in docs/DECISIONS.md). Where the documentation does not show a shape, the fixture is our assumption:

- `hunter/finder-200-no-email.json`: Hunter says no credit is charged when no email is found, but shows no example of that response. We assume status 200 with `data.email` null. To be confirmed on the first approved live call.
- `hunter/error-401.json`, `403`, `429`, `500`: the error envelope (`errors[].id/code/details`) is documented; the `id` value `invented_id` is a placeholder because the docs do not list ids for these.
- `pdl/search-200.json`: `work_email: true/false` is how the docs describe locked contact fields on the free plan. Only the fields Pipefinch asks for are included (plus `location_country`, to prove the parser ignores it).
