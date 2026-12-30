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
});
