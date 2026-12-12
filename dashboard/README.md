# Data dashboard

Interactive dashboard of the organisers' data kit (200 survey responses, work history, companies, relationships): filters, charts, relationship network, target-company reachability, quotes explorer, and a people table that copies the interview prompt for any person.

The built `dashboard.html` embeds the whole dataset, so it is **not committed**. Build it locally:

```bash
python3 dashboard/build_dashboard.py /path/to/kit_hackathon_networking
open dashboard/dashboard.html
```

Or put the kit at `data/kit_hackathon_networking/` (gitignored) and run without an argument. Needs only Python 3, no packages.
