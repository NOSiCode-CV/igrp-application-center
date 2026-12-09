import { useState } from "react";

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  IGRPCombobox: ({
    options,
    onChange,
    label,
  }: {
    options: { label: string; value: string }[];
    onChange?: (v: string) => void;
    label?: string;
  }) => (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: mock only, used to query the label in tests
    <div aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange?.(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  ),
}));

import { ReportDateRange } from "@/features/audit/components/report-date-range";
import type { DateRangeSelection } from "@/features/audit/lib/report-query";

function Harness({ onChange }: { onChange: (r: DateRangeSelection) => void }) {
  const [range, setRange] = useState<DateRangeSelection>({ preset: "7d" });
  return (
    <ReportDateRange
      range={range}
      onChange={(next) => {
        onChange(next);
        setRange(next);
      }}
    />
  );
}

const custom = {
  preset: "custom",
  from: "2026-10-29",
  to: "2026-11-05",
} as const;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date("2026-09-24T00:30:00Z")); // 23:30 on the 23rd in CV
});
afterEach(() => vi.useRealTimers());

describe("ReportDateRange", () => {
  it("switches to a preset", async () => {
    const onChange = vi.fn();
    render(<ReportDateRange range={{ preset: "7d" }} onChange={onChange} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Últimas 24 horas" }),
    );
    expect(onChange).toHaveBeenCalledWith({ preset: "24h" });
  });

  it("switches to the preset's window at once on 'Personalizado'", async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Personalizado" }),
    );
    // 7 days back from 23 Sept (CV), both ends in the platform zone
    expect(onChange).toHaveBeenCalledWith({
      preset: "custom",
      from: "2026-09-16",
      to: "2026-09-23",
    });
    expect(screen.getByText("16/09/2026 - 23/09/2026")).toBeInTheDocument();
  });

  it("shows the chosen days in the trigger and the time zone", () => {
    render(<ReportDateRange range={custom} onChange={vi.fn()} />);
    expect(screen.getByText("29/10/2026 - 05/11/2026")).toBeInTheDocument();
    expect(screen.getByText("Hora de Cabo Verde")).toBeInTheDocument();
  });

  it("opens two months with Cancelar and Aplicar período; Cancelar changes nothing", async () => {
    const onChange = vi.fn();
    render(<ReportDateRange range={custom} onChange={onChange} />);
    await userEvent.click(screen.getByText("29/10/2026 - 05/11/2026"));
    expect(screen.getAllByRole("grid")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Aplicar período" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("applies two picked days as ymd, without shifting them", async () => {
    const onChange = vi.fn();
    render(
      <ReportDateRange
        range={{ preset: "custom", from: "2026-09-10", to: "2026-09-12" }}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByText("10/09/2026 - 12/09/2026"));
    const [sept] = screen.getAllByRole("grid");
    // first click restarts the range, second ends it
    await userEvent.click(
      within(sept).getByRole("button", { name: /, 1 de setembro/ }),
    );
    await userEvent.click(
      within(sept).getByRole("button", { name: /, 3 de setembro/ }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Aplicar período" }),
    );
    expect(onChange).toHaveBeenCalledWith({
      preset: "custom",
      from: "2026-09-01",
      to: "2026-09-03",
    });
  });

  it("disables the days after today in Cabo Verde", async () => {
    render(
      <ReportDateRange
        range={{ preset: "custom", from: "2026-09-10", to: "2026-09-12" }}
        onChange={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByText("10/09/2026 - 12/09/2026"));
    const [sept] = screen.getAllByRole("grid");
    // "today" is the 23rd in Cabo Verde (the clock says the 24th in UTC)
    expect(
      within(sept).getByRole("button", { name: /, 23 de setembro/ }),
    ).toBeEnabled();
    expect(
      within(sept).getByRole("button", { name: /, 24 de setembro/ }),
    ).toBeDisabled();
  });

  it("applies a single picked day as from === to", async () => {
    const onChange = vi.fn();
    render(
      <ReportDateRange
        range={{ preset: "custom", from: "2026-09-10", to: "2026-09-12" }}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByText("10/09/2026 - 12/09/2026"));
    const [sept] = screen.getAllByRole("grid");
    await userEvent.click(
      within(sept).getByRole("button", { name: /, 1 de setembro/ }),
    );
    await userEvent.click(
      within(sept).getByRole("button", { name: /, 1 de setembro/ }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Aplicar período" }),
    );
    expect(onChange).toHaveBeenCalledWith({
      preset: "custom",
      from: "2026-09-01",
      to: "2026-09-01",
    });
  });

  it("does not search when the draft was cleared", async () => {
    const onChange = vi.fn();
    render(
      <ReportDateRange
        range={{ preset: "custom", from: "2026-09-10", to: "2026-09-10" }}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByText("10/09/2026 - 10/09/2026"));
    const [sept] = screen.getAllByRole("grid");
    // clicking the only selected day clears the draft
    await userEvent.click(
      within(sept).getByRole("button", { name: /, 10 de setembro/ }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Aplicar período" }),
    );
    expect(onChange).not.toHaveBeenCalled();
  });
});
