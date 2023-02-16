export function removeFromList(list, itemToRemove) {
    let index = list.indexOf(itemToRemove);
    if (index > -1) {
        list.splice(index, 1);
      }
}

export const cls = (input) =>
    input
        .replace(/\s+/gm, " ")
        .split(" ")
        .filter((cond) => typeof cond === "string")
        .join(" ")
        .trim();

        