import * as React from "react";
import { RxCalendar } from "react-icons/rx";

import { cn } from "../../lib/utils";
import { Button } from "./button";
import { Calendar } from "./calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

const options = { year: "numeric", month: "short", day: "numeric" };

export function DatePickerWithRange({
  className,
  initialDates,
  setDate,
}: React.HTMLAttributes<HTMLDivElement>) {
  const [chosenDates, setChosenDates] = React.useState(initialDates);
  const [isPopoverOpen, setIsPopoverOpen] = React.useState(false);

  function applyDates() {
    setDate(chosenDates);
    setIsPopoverOpen(false);
  }

  return (
    <div className={cn("grid gap-2", className)}>
      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant={"outline"}
            className={cn(
              "w-[300px] justify-start text-left font-normal",
              !chosenDates && "text-muted-foreground"
            )}
          >
            <RxCalendar className="mr-2 h-4 w-4" />
            {chosenDates?.from ? (
              chosenDates.to ? (
                <>
                  {new Date(chosenDates.from).toLocaleDateString(
                    "en-US",
                    options
                  )}{" "}
                  -{" "}
                  {new Date(chosenDates.to).toLocaleDateString(
                    "en-US",
                    options
                  )}
                </>
              ) : (
                new Date(chosenDates.from).toLocaleDateString("en-US", options)
              )
            ) : (
              <span>Pick a date</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto p-0 flex flex-col space-y-1"
          align="start"
        >
          <Calendar
            initialFocus
            mode="range"
            defaultMonth={chosenDates?.from}
            selected={chosenDates}
            onSelect={setChosenDates}
            numberOfMonths={2}
          />
          <div className="flex flex-wrap space-x-2 p-3 justify-end">
            <Button
              variant={"outline"}
              size={"sm"}
              onClick={() => {
                setIsPopoverOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button variant={"default"} size={"sm"} onClick={applyDates}>
              Apply
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
