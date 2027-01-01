import { act, render, screen } from "@testing-library/react-native";
import { Octopus } from "../../components/Octopus";
import { setLook } from "../look";

describe("the penguins look", () => {
  afterEach(() => act(() => setLook("")));

  it("swaps the octopus for a penguin", async () => {
    await render(<Octopus mood="idle" />);
    expect(screen.queryByTestId("penguin")).toBeNull();
    await act(async () => setLook("penguins"));
    expect(screen.queryByTestId("penguin")).not.toBeNull();
  });

  it("shows a camel in the egypt look", async () => {
    await render(<Octopus mood="idle" />);
    await act(async () => setLook("egypt"));
    expect(screen.queryByTestId("camel")).not.toBeNull();
  });

  it.each(["volcano", "space", "dungeon", "elves", "cats", "dogs", "christmas"])("shows the character of the %s look", async (look) => {
    await render(<Octopus mood="idle" />);
    await act(async () => setLook(look));
    expect(screen.queryByTestId(`mascot-${look}`)).not.toBeNull();
  });
});
