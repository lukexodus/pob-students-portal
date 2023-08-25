import React, { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Line, LineChart, ResponsiveContainer, Tooltip } from "recharts";
import { computePercentageRatio } from "../utils/utils";
import axios from "axios";
import { useToast } from "./contexts/ToastContext";
import Spinner from "./Spinner";

const data = [
  {
    average: 400,
    today: 240,
  },
  {
    average: 300,
    today: 139,
  },
  {
    average: 200,
    today: 980,
  },
  {
    average: 278,
    today: 390,
  },
  {
    average: 189,
    today: 480,
  },
  {
    average: 239,
    today: 380,
  },
  {
    average: 349,
    today: 430,
  },
];

const OverviewInventory = () => {
  const { setToast } = useToast();

  const params = {};

  useEffect(() => {
    axios
      .get("/api/v1/inventory/overview", { params: params })
      .then((res) => {
        if (res.data.success) {
          setToast({ message: res.data.msg, icon: "check", lifetime: 5000 });
          console.log("res.data", res.data);
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Error fetching inventory overview");
        console.error(err);
        setToast({ message: "An error occured", icon: "cross" });
      });
  }, []);

  return (
    <div>
      <Card className="bg-[#5355e0] text-white border-indigo-300 border-opacity-50 border-2">
        <CardHeader>
          <CardTitle>Exercise Minutes</CardTitle>
          <CardDescription className="text-gray-100">
            Your excercise minutes are ahead of where you normally are.
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-4">
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{
                  top: 5,
                  right: 10,
                  left: 10,
                  bottom: 0,
                }}
              >
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="rounded-lg border bg-background p-2 shadow-sm">
                          <div className="grid grid-cols-2 gap-2">
                            <div className="flex flex-col">
                              <span className="text-[0.70rem] uppercase text-muted-foreground">
                                Average
                              </span>
                              <span className="font-bold text-muted-foreground">
                                {payload[0].value}
                              </span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[0.70rem] uppercase text-muted-foreground">
                                Today
                              </span>
                              <span className="font-bold text-muted-foreground">
                                {payload[1].value}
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
                  dataKey="average"
                  activeDot={{
                    r: 6,
                    style: { fill: "#ffffff", opacity: 0.25 },
                  }}
                  style={{
                    stroke: "#ffffff",
                    opacity: 0.25,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="today"
                  strokeWidth={2}
                  activeDot={{
                    r: 8,
                    style: { fill: "#ffffff" },
                  }}
                  style={{
                    stroke: "#ffffff",
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OverviewInventory;
