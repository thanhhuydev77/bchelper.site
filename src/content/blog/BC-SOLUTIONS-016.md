---
id: BC-SOLUTIONS-016
title: "One Lookup, Multiple Serials: Extending Item Tracking Lines in AL"
date: 2026-12-04
excerpt: "The hard part of adding multi-select to Item Tracking Lines isn't the button. It's bringing the right temporary rows back from the standard lookup."
tags:
  - Item Tracking
  - Serial Numbers
  - Temporary Records
  - AL Programming
draft: false
format: markdown
---

## The request sounded like one button

Imagine a Sales Order line for three serialized units. One serial is already on the tracking lines. The operator wants to Ctrl-click the other two and get back to the order. Business Central already has **Select Entries**, but that workflow asks the operator to enter a selected quantity. For serials, I wanted the selection itself to mean one unit per row.

The obvious shortcut is to show a list of serial numbers and insert two lines. But an item ledger entry can tell you that a serial exists without telling you that it's available **for this line, in this bin**. And a lookup that shows the right rows can still hand the caller the wrong set if it hands back a different temporary buffer.

> **The design:** Let Business Central calculate availability. Let the custom action narrow the candidates and translate the selected rows into tracking lines.

## First, keep the standard lookup honest

Start with the current `Tracking Specification`: the source line, item, variant, location, and bin. Run the standard `Item Tracking Data Collection` lookup and use its temporary `Entry Summary`. The reservation buffer matters too. In the reference design, a manual subscriber captures it during the lookup call, then unbinds before the modal opens. The summary page gets both buffers; it isn't a separate list built from item ledger entries.

From there, the custom rule is small: hide blank serials and serials already present on the current tracking lines. Keep a row only if it can supply one base unit after accounting for reservations. On a bin-controlled line, apply that test to the quantity selectable from the bin as well. An item can pass at the location and fail at the bin. That's the case a simple on-hand filter misses.

## The lookup has to give back the very same rows

The detail worth getting right is where the selection filter runs. The operator marks rows in the lookup's temporary table. A fresh variable of the same record type isn't automatically looking at those rows. Microsoft documents a page-side helper for this case: share the page's temporary data, then apply the page selection.

```al ReadSelection.al
procedure ReadSelectedSerialRows(var SelectedRows: Record "Entry Summary" temporary)
begin
    SelectedRows.Copy(Rec, true);
    CurrPage.SetSelectionFilter(SelectedRows);
end;
```

Put this on the lookup page or page extension with temporary `Entry Summary` as its source, and call it after `LookupOK`. On cancel, exit without inserting anything. Keep the filters returned by the helper when you iterate the selected rows. A `Reset()` at that point can remove the selection you just asked the page for.

## Selection is not reservation

Say `SN-101` is already assigned. The operator picks `SN-102` and `SN-103`; another available serial, `SN-104`, is left unselected. The result should be exactly **two new tracking lines**, not three, and the undefined quantity should go from two base units to zero. That one example catches a selection filter that accidentally returns the whole buffer.

Before inserting, check the full batch against the remaining base quantity and reject duplicate serials. For each row, keep the source line and tracking details, validate one base unit with the correct sign, then use the page's normal insert flow. Recalculate the totals after the batch. Keep the standard availability checks: another operator can claim a serial between opening the lookup and saving the tracking lines. The custom action isn't a lock.

**The three sandbox checks I'd run first:** select two out of three visible rows; try a serial available at the location but not in the source bin; and have two sessions pick the same serial before either saves. Those are expected behaviors to verify, not results measured for this article.

## References

- [Microsoft Learn: Item tracking availability](https://learn.microsoft.com/en-us/dynamics365/business-central/design-details-item-tracking-availability)
- [Microsoft Learn: Page.SetSelectionFilter with temporary records](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/developer/methods-auto/page/page-setselectionfilter-method)
