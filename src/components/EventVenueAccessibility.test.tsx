import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import EventVenueAccessibility from "./EventVenueAccessibility";
import { rowToEvent, type DbRow } from "@/hooks/useEvents";

afterEach(cleanup);

describe("physical venue accessibility confirmation", () => {
  it("marks an explicitly confirmed venue", () => {
    const event = rowToEvent({ venue_accessible: true } as DbRow);
    render(<EventVenueAccessibility accessible={event.venueAccessible} />);
    expect(screen.getByText("מקום נגיש")).toBeInTheDocument();
  });

  it.each([false, null, undefined])("does not claim accessibility for %s, including older offline rows", (value) => {
    const event = rowToEvent({ venue_accessible: value } as DbRow);
    render(<EventVenueAccessibility accessible={event.venueAccessible} />);
    expect(screen.queryByText("מקום נגיש")).not.toBeInTheDocument();
  });
});