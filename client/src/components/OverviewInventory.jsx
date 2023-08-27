import React, { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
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
  PieChart,
  Pie,
  Legend,
  Cell,
} from "recharts";
import {
  calculatePercentageChange,
  getDatesListFromRange,
  getCountOfDatesInRange,
} from "../utils/utils";
import axios from "axios";
import { useToast } from "./contexts/ToastContext";
import { useData } from "./contexts/DataContext";
import Spinner from "./Spinner";
import LoadingArrows from "./LoadingArrows";
import { DataTable } from "./DataTable";

const COLORS = [
  "#74bcfc",
  "#19e8c2",
  "#FFBB28",
  "#FF8042",
  "#ef8381",
  "#ef86e6",
  "#f0f477",
  "#6de0dc",
  "#b8e06d",
  "#fc6ce2",
];

const itemsTableColumns = [
  {
    accessorKey: "item",
    header: "Item",
  },
  {
    accessorKey: "itemsBorrowed",
    header: "Borrowed",
  },
];

const usersTableColumns = [
  {
    accessorKey: "user",
    header: "User",
  },
  {
    accessorKey: "itemsBorrowed",
    header: "Borrowed",
  },
];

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
  const [rankingsTab, setRankingsTab] = useState("items");
  const [itemsRankingDataList, setItemsRankingDataList] = useState([]);
  const [usersRankingDataList, setUsersRankingDataList] = useState([]);
  const [sectionsDataList, setSectionsDataList] = useState([]);
  const [totalItemsBorrowed, setTotalItemsBorrowed] = useState(null);

  useEffect(() => {
    setIsOverviewDataRefreshing(true);
    const params = {
      previousDataRange:
        localStorage.getItem("inventoryOverviewPreferredRange") || 7,
    };

    if (isCustom) {
      params.customDates = customDates;
    } else {
      params.previousDataRange = previousDataRange;
    }

    axios
      .get("/api/v1/inventory/overview", { params: params })
      .then((res) => {
        if (res.data.success) {
          let historyRecords = res.data.historyRecords;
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
          const targetDates = [];
          for (let i = dates.length - timesToIterate; i < dates.length; i++) {
            const dateStr = dates[i];
            targetDates.push(dateStr);
            const prevDate = new Date(dateStr);
            prevDate.setDate(prevDate.getDate() - timesToIterate);
            const prevDateStr = prevDate.toISOString().split("T")[0];
            const xLabelDateOptions = {
              month: "short",
              day: "numeric",
            };
            datesData.push({
              val: historyRecords
                .filter((_) => _.date.split("T")[0] === dateStr)
                .reduce((sum, obj) => sum + obj.itemsToBorrowNum, 0),
              prevVal: historyRecords
                .filter((_) => _.date.split("T")[0] === prevDateStr)
                .reduce((sum, obj) => sum + obj.itemsToBorrowNum, 0),
              date: new Date(dateStr).toLocaleString(
                "en-US",
                xLabelDateOptions
              ),
              prevDate: new Date(prevDateStr).toLocaleString(
                "en-US",
                xLabelDateOptions
              ),
            });
          }
          setLineChartData(datesData);

          const usersDataList = [];
          const itemsDataList = [];
          const sectionsDataList = [];
          historyRecords = historyRecords.filter((_) =>
            targetDates.includes(new Date(_.date).toISOString().split("T")[0])
          );
          for (const historyObj of historyRecords) {
            const borrowingUser = usersDataList.find(
              (_) => _._id === historyObj.borrowingUser._id
            );
            if (borrowingUser) {
              borrowingUser.itemsBorrowed += historyObj.itemsToBorrowNum;
            } else {
              usersDataList.push({
                _id: historyObj.borrowingUser._id,
                user: `${historyObj.borrowingUser.firstName} ${historyObj.borrowingUser.lastName}`,
                itemsBorrowed: historyObj.itemsToBorrowNum,
              });
            }

            const itemObj = itemsDataList.find(
              (_) => _._id === historyObj.item._id
            );
            if (itemObj) {
              itemObj.itemsBorrowed += historyObj.itemsToBorrowNum;
            } else {
              itemsDataList.push({
                _id: historyObj.item._id,
                item: historyObj.item.item,
                itemsBorrowed: historyObj.itemsToBorrowNum,
              });
            }

            if (historyObj.borrowingUser.section) {
              const sectionObj = sectionsDataList.find(
                (_) =>
                  _.name ===
                  data.map.sections.find(
                    (_) => _.value === historyObj.borrowingUser.section
                  ).name
              );
              if (sectionObj) {
                sectionObj.itemsBorrowed += historyObj.itemsToBorrowNum;
              } else {
                sectionsDataList.push({
                  name: data.map.sections.find(
                    (_) => historyObj.borrowingUser.section === _.value
                  ).name,
                  value: historyObj.itemsToBorrowNum,
                });
              }
            }
          }
          usersDataList.sort((a, b) => b.itemsBorrowed - a.itemsBorrowed);
          itemsDataList.sort((a, b) => b.itemsBorrowed - a.itemsBorrowed);
          sectionsDataList.sort((a, b) => b.itemsBorrowed - a.itemsBorrowed);
          setUsersRankingDataList(usersDataList);
          setItemsRankingDataList(itemsDataList);
          setSectionsDataList(sectionsDataList);
          setIsHistoryRecordsReady(true);
          setTotalItemsBorrowed(
            sectionsDataList.reduce((sum, obj) => sum + obj.value, 0)
          );
          console.log(
            "sectionsDataList",
            sectionsDataList,
            sectionsDataList.reduce((sum, obj) => sum + obj.value, 0)
          );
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
    <div className="">
      {isOverviewDataReady ? (
        <div className="grid gap-7 grid-cols-12">
          <Card className="bg-[#5355e0] text-white border-indigo-300 border-opacity-50 border-2 col-span-12">
            <CardHeader className="flex flex-col xl:flex-row xl:items-center xl:justify-between space-y-3 xl:space-x-10 xl:space-y-0 w-full">
              <div className="w-full">
                <CardTitle>
                  Timeline
                  {isOverviewDataRefreshing ? (
                    <LoadingArrows className="ml-3 inline-block w-5 h-5" />
                  ) : (
                    ""
                  )}
                </CardTitle>
                <CardDescription className="text-gray-100">
                  Number of items borrowed (approved) within the specified
                  period.
                </CardDescription>
              </div>
              <div className="flex flex-col space-y-2 md:flex-row md:space-x-3 md:space-y-0">
                <Select
                  defaultValue={
                    localStorage.getItem("inventoryOverviewPreferredRange") ||
                    "7"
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
            <CardContent className="">
              <div className="h-[200px] 2xl:h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={lineChartData}
                    margin={{
                      top: 5,
                      right: 10,
                      left: 0,
                      bottom: 5,
                    }}
                  >
                    <XAxis
                      dataKey="date"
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
                          // console.log("payload", payload);
                          return (
                            <div className="rounded-lg border bg-background p-2 shadow-sm">
                              <div className="grid grid-cols-2 gap-2">
                                <div className="flex flex-col">
                                  <span className="text-[0.70rem] uppercase text-muted-foreground">
                                    {payload[0].payload.prevDate}
                                  </span>
                                  <span className="font-bold text-muted-foreground">
                                    {payload[0].value}
                                  </span>
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[0.70rem] uppercase text-muted-foreground">
                                    {payload[0].payload.date}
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
                                      payload[0].value === 0 ||
                                      payload[1].value === 0
                                        ? "text-muted-foreground"
                                        : payload[0].value > payload[1].value
                                        ? "text-red-400"
                                        : payload[0].value < payload[1].value
                                        ? "text-green-400"
                                        : ""
                                    }`}
                                  >
                                    {calculatePercentageChange(
                                      payload[0].value,
                                      payload[1].value
                                    )}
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
          </Card>
          <Card className="bg-[#5355e0] text-white border-indigo-300 border-opacity-50 border-2 col-span-12 xl:col-span-6">
            <CardHeader>
              <CardTitle>
                Rankings
                {isOverviewDataRefreshing ? (
                  <LoadingArrows className="ml-3 inline-block w-5 h-5" />
                ) : (
                  ""
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs
                defaultValue="items"
                className="w-full"
                value={rankingsTab}
                onValueChange={setRankingsTab}
              >
                <TabsList className="">
                  <TabsTrigger value="items">Items</TabsTrigger>
                  <TabsTrigger value="users">Users</TabsTrigger>
                </TabsList>
                <TabsContent value="items">
                  <DataTable
                    columns={itemsTableColumns}
                    data={itemsRankingDataList}
                    className="max-h-72 min-h-48 overflow-y-auto"
                  />
                </TabsContent>
                <TabsContent value="users">
                  <DataTable
                    columns={usersTableColumns}
                    data={usersRankingDataList}
                    className="max-h-72 min-h-48 overflow-y-auto"
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          <Card className="bg-[#5355e0] text-white border-indigo-300 border-opacity-50 border-2 col-span-12  xl:col-span-6">
            <CardHeader>
              <CardTitle>
                By Section
                {isOverviewDataRefreshing ? (
                  <LoadingArrows className="ml-3 inline-block w-5 h-5" />
                ) : (
                  ""
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {sectionsDataList.length !== 0 ? (
                <div className="w-full h-72">
                  <ResponsiveContainer>
                    <PieChart width={500} height={500}>
                      <Pie
                        dataKey="value"
                        isAnimationActive={true}
                        data={sectionsDataList}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        fill="#8884d8"
                        label={(props) =>
                          `${((props.value / totalItemsBorrowed) * 100).toFixed(
                            0
                          )}%`
                        }
                      >
                        {sectionsDataList.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex items-center justify-center w-full text-sm">
                  No results.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Spinner />
      )}
    </div>
  );
};

export default OverviewInventory;
