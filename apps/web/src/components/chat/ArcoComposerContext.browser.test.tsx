import { useRef } from "react";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import "~/index.css";
import { render } from "../../../test/render";
import { ArcoComposerContext } from "./ArcoComposerContext";

function Fixture(props: {
  onFiles: () => void;
  onMention: () => void;
  onSkills?: (() => void) | undefined;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  return (
    <div ref={anchor} className="relative mx-auto w-[500px]">
      <ArcoComposerContext anchor={anchor} draft {...props} />
    </div>
  );
}

it("filters to the chosen context action and executes it once with Enter", async () => {
  const onFiles = vi.fn();
  const onMention = vi.fn();
  const onSkills = vi.fn();
  await using _screen = await render(
    <Fixture onFiles={onFiles} onMention={onMention} onSkills={onSkills} />,
  );
  await page.getByRole("combobox", { name: "Add context" }).click();
  const search = page.getByRole("combobox", { name: "Search composer actions" });
  await expect.element(search).toHaveFocus();
  await search.fill("Mention");
  await expect.element(page.getByRole("option", { name: /Mention context/ })).toBeVisible();
  await expect.element(page.getByRole("option", { name: /Attach files/ })).not.toBeInTheDocument();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect.poll(() => onMention.mock.calls.length).toBe(1);
  expect(onFiles).not.toHaveBeenCalled();
  expect(onSkills).not.toHaveBeenCalled();
});

it("does not display absent capabilities and exits without submitting on Escape", async () => {
  const onFiles = vi.fn();
  const onMention = vi.fn();
  await using _screen = await render(<Fixture onFiles={onFiles} onMention={onMention} />);
  const trigger = page.getByRole("combobox", { name: "Add context" });
  await trigger.click();
  await expect.element(page.getByRole("option", { name: /Attach files/ })).toBeVisible();
  await expect.element(page.getByRole("option", { name: /Attach folder/ })).not.toBeInTheDocument();
  await expect
    .element(page.getByRole("option", { name: /Skills and commands/ }))
    .not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await expect
    .element(page.getByRole("combobox", { name: "Search composer actions" }))
    .not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
  expect(onFiles).not.toHaveBeenCalled();
  expect(onMention).not.toHaveBeenCalled();
});
