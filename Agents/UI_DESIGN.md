# Simple UI Design
## Personal Expense Tracker

## Design goal

Make it easy to answer three questions: How much did I spend? What did I spend it on? How do I add a transaction?

## Navigation

Use three simple navigation items:

- **Dashboard**
- **Transactions**
- **Add transaction**

On desktop, show these in a small left sidebar. On mobile, use a bottom navigation bar. Put the signed-in user's profile and sign-out action in the top-right menu.

## Screen 1: Dashboard

```text
┌──────────────────────────────────────────────────────────┐
│ Expense Tracker                                  Profile │
├───────────────┬──────────────────────────────────────────┤
│ Dashboard     │ December 2026                  [Add +]   │
│ Transactions  │                                          │
│ Add           │ ┌────────────┐ ┌────────────┐ ┌────────┐│
│               │ │ Income     │ │ Expenses   │ │Balance ││
│               │ │ ₹30,000    │ │ ₹12,500    │ │₹17,500 ││
│               │ └────────────┘ └────────────┘ └────────┘│
│               │                                          │
│               │ Recent transactions                      │
│               │ Food       Groceries       -₹500         │
│               │ Salary     Monthly pay     +₹30,000      │
│               │ Transport  Bus fare        -₹80          │
│               │                         [View all]       │
└───────────────┴──────────────────────────────────────────┘
```

Keep the dashboard focused on the selected month, three totals, and the latest five transactions. Avoid adding charts to the first version.

## Screen 2: Transactions

Show a simple list with:

- Date
- Category and note
- Amount
- Edit and delete actions

At the top, provide a month selector and a type filter: **All**, **Income**, **Expenses**. Add pagination when the list grows. Show an empty message and an **Add your first transaction** button when there are no records.

## Screen 3: Add or edit transaction

Use one form for both adding and editing:

```text
Add transaction

Type          [ Expense ▼ ]
Amount        [ ₹             ]
Category      [ Choose one  ▼ ]
Date          [ YYYY-MM-DD     ]
Note          [ Optional       ]

[Cancel]                    [Save transaction]
```

Show validation directly beside the field. After saving, show a short success message and return to the transaction list or dashboard.

## Simple visual style

- Page background: very light gray.
- Cards and forms: white with a thin light-gray border.
- Main text: dark charcoal.
- Primary button: deep blue.
- Expense amount: dark red; income amount: green.
- Use one readable sans-serif font and generous spacing.
- Keep labels visible; do not rely on placeholder text alone.

## Mobile behavior

- Stack the three summary cards vertically or show them in a compact two-column layout.
- Make the Add button easy to reach.
- Show each transaction as a compact card instead of squeezing desktop columns.
- Keep form controls full width and buttons large enough to tap.

## SSR and browser interactivity

- Render the dashboard and initial transaction list on the server for the signed-in user.
- Use browser-side React for the add/edit form, filters, and delete confirmation.
- After a change, refresh the displayed server data so totals and lists stay in sync.

## Build order

1. Create the dashboard layout with sample data.
2. Build the transaction list.
3. Build the add/edit form.
4. Connect the form and list to the API.
5. Add mobile styling and loading, empty, success, and error states.
