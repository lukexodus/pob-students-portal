import React, { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "./ui/card";
import { DatePickerWithRange } from "./ui/DatePickerWithRange";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  calculatePercentageChange,
  getDatesListFromRange,
  getCountOfDatesInRange,
} from "../utils/utils";
import axios from "axios";
import { useToast } from "./contexts/ToastContext";
import Spinner from "./Spinner";
import { useData } from "./contexts/DataContext";
import LoadingArrows from "./LoadingArrows";

const OverviewInventory = () => {
  const { setToast } = useToast();
  const { data } = useData();

  const [isOverviewDataReady, setIsOverviewDataReady] = useState(false);
  const [isHistoryRecordsReady, setIsHistoryRecordsReady] = useState(false);
  const [previousDataRange, setPreviousDataRange] = useState(7);
  const [isCustom, setIsCustom] = useState(false);
  const [customDates, setCustomDates] = useState();
  const [lineChartData, setLineChartData] = useState(null);
  const [isOverviewDataRefreshing, setIsOverviewDataRefreshing] =
    useState(false);

  useEffect(() => {
    setIsOverviewDataRefreshing(true);
    const params = {
      previousDataRange:
        localStorage.getItem("inventoryOverviewPreferredRange") || 7,
    };
    console.log("isCustom", isCustom);

    if (isCustom) {
      params.customDates = customDates;
    } else {
      params.previousDataRange = previousDataRange;
    }

    axios
      .get("/api/v1/inventory/overview", { params: params })
      .then((res) => {
        if (res.data.success) {
          console.log("res.data", res.data);
          const historyRecords = res.data.historyRecords;
          const datesData = [];
          const dates = getDatesListFromRange(
            res.data.startDate,
            res.data.endDate
          );
          let timesToIterate;
          if (isCustom) {
            timesToIterate = Math.ceil(
              getCountOfDatesInRange(res.data.startDate, res.data.endDate) / 2
            );
          } else {
            timesToIterate = previousDataRange === 0 ? 1 : previousDataRange;
          }
          for (let i = dates.length - timesToIterate; i < dates.length; i++) {
            const dateStr = dates[i];
            const prevDate = new Date(dateStr);
            prevDate.setDate(
              prevDate.getDate() -
                (timesToIterate !== 1 ? timesToIterate + 1 : timesToIterate)
            );
            const prevDateStr = prevDate.toISOString().split("T")[0];
            datesData.push({
              date: dateStr,
              prevDate: prevDateStr,
              val: historyRecords
                .filter((_) => _.date.split("T")[0] === dateStr)
                .reduce((sum, obj) => sum + obj.itemsToBorrowNum, 0),
              prevVal: historyRecords
                .filter((_) => _.date.split("T")[0] === prevDateStr)
                .reduce((sum, obj) => sum + obj.itemsToBorrowNum, 0),
            });
          }
          setLineChartData(datesData);
          console.log("datesData", datesData);
          setIsHistoryRecordsReady(true);
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Error fetching inventory overview");
        console.error(err);
        setToast({ message: "An error occured", icon: "cross" });
      })
      .finally(() => {
        setIsOverviewDataRefreshing(false);
      });
  }, [customDates, previousDataRange]);

  useEffect(() => {
    if (isHistoryRecordsReady && data) {
      setIsOverviewDataReady(true);
    }
  }, [isHistoryRecordsReady]);

  function dateRangeSelectOnChange(val) {
    if (val === "custom") {
      setIsCustom(true);
    } else {
      setIsCustom(false);
      setPreviousDataRange(parseInt(val));
    }
  }

  return (
    <div>
      {isOverviewDataReady ? (
        <Card className="bg-[#5355e0] text-white border-indigo-300 border-opacity-50 border-2">
          <CardHeader className="flex flex-col xl:flex-row xl:items-center xl:justify-between space-y-3 xl:space-x-10 xl:space-y-0 w-full">
            <div className="w-full">
              <CardTitle>
                Data Overview
                {isOverviewDataRefreshing ? (
                  <LoadingArrows className="ml-3 inline-block w-5 h-5" />
                ) : (
                  ""
                )}
              </CardTitle>
              <CardDescription className="text-gray-100">
                Observe, compare, analyze data.
              </CardDescription>
            </div>
            <div className="flex flex-col space-y-2 md:flex-row md:space-x-3 md:space-y-0">
              <Select
                defaultValue={
                  localStorage.getItem("inventoryOverviewPreferredRange") || "7"
                }
                onValueChange={dateRangeSelectOnChange}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Today</SelectItem>
                  <SelectItem value="1">Yesterday</SelectItem>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
              {isCustom ? (
                <DatePickerWithRange
                  className="w-min"
                  initialDates={{
                    from: new Date(),
                    to: new Date().setDate(new Date().getDate() - 7),
                  }}
                  setDate={setCustomDates}
                />
              ) : (
                ""
              )}
            </div>
          </CardHeader>
          <CardContent className="pb-4">
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={lineChartData}
                  margin={{
                    top: 5,
                    right: 10,
                    left: 10,
                    bottom: 0,
                  }}
                >
                  <XAxis
                    dataKey="name"
                    style={{
                      stroke: "#ffffff",
                    }}
                  />
                  <YAxis
                    style={{
                      stroke: "#ffffff",
                    }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        console.log("payload", payload);
                        return (
                          <div className="rounded-lg border bg-background p-2 shadow-sm">
                            <div className="grid grid-cols-2 gap-2">
                              <div className="flex flex-col">
                                <span className="text-[0.70rem] uppercase text-muted-foreground">
                                  {new Date(
                                    payload[0].payload.prevDate
                                  ).toLocaleString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                  })}
                                </span>
                                <span className="font-bold text-muted-foreground">
                                  {payload[0].value}
                                </span>
                              </div>
                              <div className="flex flex-col">
                                <span className="text-[0.70rem] uppercase text-muted-foreground">
                                  {new Date(
                                    payload[0].payload.date
                                  ).toLocaleString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                  })}
                                </span>
                                <span className="font-bold text-muted-foreground">
                                  {payload[1].value}
                                </span>
                              </div>
                              <div className="flex flex-col">
                                <span className="text-[0.70rem] uppercase text-muted-foreground">
                                  Ratio
                                </span>
                                <span
                                  className={`font-bold ${
                                    payload[0].value > payload[1].value
                                      ? "text-red-400"
                                      : payload[0].value < payload[1].value
                                      ? "text-green-400"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  {calculatePercentageChange(
                                    payload[0].value,
                                    payload[1].value
                                  )}
                                  %
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      return null;
                    }}
                  />
                  <Line
                    type="monotone"
                    strokeWidth={2}
                    dataKey="prevVal"
                    activeDot={{
                      r: 6,
                      style: { fill: "#ffffff", opacity: 0.25 },
                    }}
                    style={{
                      stroke: "#ffffff",
                      opacity: 0.5,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="val"
                    strokeWidth={2}
                    activeDot={{
                      r: 8,
                      style: { fill: "#ffffff" },
                    }}
                    style={{
                      stroke: "#ffffff",
                    }}
                  />
                  <CartesianGrid
                    vertical={false}
                    style={{
                      stroke: "#ffffff",
                      opacity: 0.2,
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
          <CardFooter>Footer</CardFooter>
        </Card>
      ) : (
        <Spinner />
      )}
    </div>
  );
};

export default OverviewInventory;
