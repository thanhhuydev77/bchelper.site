---
id: BC-SOLUTIONS-016
title: "Selecting Multiple Serial Numbers in Business Central Item Tracking Lines"
date: 2026-12-04
excerpt: "Add a serial-only multi-select action that reuses the standard Item Tracking Summary and respects reservations, bins, and the remaining quantity."
tags:
  - Item Tracking
  - Serial Numbers
  - Reservation Entry
  - AL Programming
draft: false
format: markdown
---

## Background

When an outbound line needs several serialized units, you can enter the numbers individually or use the standard **Select Entries** action and enter the selected quantity for each row. For an operator who already knows which units to pick, I wanted a shorter path: select several serial numbers in one lookup, then add one tracking line for each selected unit.

> **Scope:** This example is about allocating existing serial numbers on an outbound line. It is not a replacement for the standard Item Tracking Lines page, a way to create new serial numbers, or a guarantee that stock remains available after a lookup.

## The Solution

Add a **Select Serial Numbers** action to **Item Tracking Lines**. Reuse the standard **Item Tracking Summary** and its availability data instead of maintaining a second list of serial numbers. Narrow that list to eligible serials for this line, then bring back the user's selection without bypassing the standard tracking validation.

A small example: an outbound line needs three units and already has `SN-101` assigned. If `SN-102` and `SN-103` are available in the source bin, the operator can select them together. If `SN-104` exists at the location but cannot be picked from that bin, it should not appear as a candidate.

## Technical Implementation

::: step 1. Start with the current tracking context

Enable the action only when the page allows editing and inserting serial tracking lines. Use the current source tracking specification, including the item, variant, location, and bin. Read the undefined quantity **in base units**, not the document quantity before unit-of-measure conversion.

:::

::: step 2. Build the candidate list from standard availability

Use the standard **Item Tracking Data Collection** lookup to populate the temporary summary. A manually bound event subscriber can capture the temporary reservation entries needed by the lookup. Keep the subscription scoped to the lookup call; make sure it does not stay active for unrelated actions.

Exclude blank serial numbers and serials already on the current tracking lines. Use the summary's availability for the serial and, when bins are active, check the quantity selectable from the source bin. In both checks, account for non-specific reservations as appropriate to the standard event and buffer in your version. Do not fall back to a location-wide on-hand quantity.

:::

::: step 3. Read the selection, then validate the whole batch

Run **Item Tracking Summary** in lookup mode. On cancel, do nothing. If the lookup uses a temporary source table, expose a page method that shares its temporary data before applying the selection filter. Do not assume that calling `SetSelectionFilter` on a separate temporary record gives you the page's selected rows.

**Temporary selection helper (illustrative AL)**
```al
procedure ReadSelectedEntries(var Selected: Record "Entry Summary" temporary)
begin
    Selected.Copy(Rec, true);
    CurrPage.SetSelectionFilter(Selected);
end;
```

This pattern belongs on the lookup page or its extension, where `Rec` is the temporary `Entry Summary` on which the user made the selection. Keep the selection filters intact while iterating. Before inserting, reject duplicates within the batch or against existing tracking lines, validate that the number of selected serials fits the remaining base quantity, and let the standard flow recheck availability. A lookup is a snapshot, not a reservation.

:::

::: step 4. Add one tracking line per serial

Set the source and item context on each tracking line, copy the selected tracking details, and validate the signed base quantity as one unit per serial. Preserve relevant tracking dates. Refresh the page totals so the operator can see the remaining undefined quantity immediately. Keep transfer and reclassification behavior out of the rollout until those paths have their own tests.

:::

## Testing & Verification

Use a sandbox and check these cases on your target Business Central version before rolling out the action. These are expected results, not reported test outcomes.

| Scenario | Expected result |
| --- | --- |
| Select two eligible serials for two remaining base units | Two distinct tracking lines are added; undefined quantity becomes zero |
| Serial already assigned on the current line or unavailable in the source bin | The serial is not offered, or the selection is rejected if availability changed |
| Select more serials than the remaining base quantity | The batch is rejected without leaving partial lines |
| Cancel the lookup | Existing tracking lines and quantities are unchanged |
| Two sessions choose the same serial before either saves | Standard availability is rechecked; verify the conflicting allocation is surfaced and cannot be silently posted |

## Key Takeaways

::: pros
- Reuse the standard tracking summary rather than computing serial availability from scratch.
- Keep multi-select as a convenience at the UI layer; keep quantity, reservation, and posting checks in the standard flow.
- Verify the lookup events and temporary-buffer behavior against the symbols for your target Business Central version.
:::

## References

- [Work with item tracking in Business Central](https://learn.microsoft.com/en-us/dynamics365/business-central/inventory-how-work-item-tracking)
- [Design details: Item tracking availability](https://learn.microsoft.com/en-us/dynamics365/business-central/design-details-item-tracking-availability)
- [Page.SetSelectionFilter and temporary records](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/developer/methods-auto/page/page-setselectionfilter-method)
