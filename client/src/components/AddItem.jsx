import React, { useState, useEffect } from "react";
import { useForm, processFormState } from "./hooks/formHook";
import { useToast } from "./contexts/ToastContext";
import Input from "./Input";
import Button from "./Button";
import Select from "./Select";
import axios from "axios";
import { useCustomModal } from "./contexts/CustomModalContext";
import Loading from "./Loading";
import { AiOutlineCheckSquare } from "react-icons/ai";
import { GrHostMaintenance } from "react-icons/gr";
import { GiAutoRepair, GiConsoleController } from "react-icons/gi";
import { SlMagnifierRemove } from "react-icons/sl";
import { MdBrokenImage } from "react-icons/md";
import Tooltip from "./Tooltip";

const selectPerson = "Select Person";
const selectPlace = "Select Place";
const selectCategory = "Select Category";

const validateForm = (formState) => {
  const fieldEmptyMsg = "Some of the required fields are empty";
  if (
    !formState.item ||
    !formState.personInCharge ||
    !formState.placeToFind ||
    !formState.category ||
    formState.category === selectCategory ||
    !formState.totalItemsNum ||
    !formState.duration
  ) {
    return fieldEmptyMsg;
  }

  const negativeValueMsg = " cannot be a negative value";

  if (parseInt(formState.totalItemsNum) < 0) {
    return "Total number" + negativeValueMsg;
  }
  if (parseInt(formState.underMaintenanceNum) < 0) {
    return "Under maintenance items number" + negativeValueMsg;
  }
  if (parseInt(formState.inRepairNum) < 0) {
    return "In repair items number" + negativeValueMsg;
  }
  if (parseInt(formState.lostNum) < 0) {
    return "Lost items number" + negativeValueMsg;
  }
  if (parseInt(formState.damagedNum) < 0) {
    return "Damaged items number" + negativeValueMsg;
  }
};

const AddItem = ({ setInInventoryListByCategoryMode, ...props }) => {
  const { setToast } = useToast();
  const { setCustomModal } = useCustomModal();

  const [render, setRender] = useState(false);

  const [adminUsers, setAdminUsers] = useState([]);
  const [isAdminUsersReady, setIsAdminUsersReady] = useState(false);
  const [places, setPlaces] = useState([]);
  const [isPlacesReady, setIsPlacesReady] = useState(false);
  const [categories, setCategories] = useState([]);
  const [isCategoriesReady, setIsCategoriesReady] = useState(false);
  const [isFormReady, setIsFormReady] = useState(false);
  const [isStatusFormOpen, setIsStatusFormOpen] = useState(false);

  const [formState, inputHandler, setFormData] = useForm({
    item: { value: "" },
    personInCharge: { value: [] },
    placeToFind: { value: [] },
    category: { value: "" },
    duration: { value: 2 },
    totalItemsNum: { value: 1 },
    underMaintenanceNum: { value: 0 },
    inRepairNum: { value: 0 },
    lostNum: { value: 0 },
    damagedNum: { value: 0 },
    description: { value: "" },
  });

  const [availableNum, setAvailableNum] = useState(1);

  const [totalNumDynamicValue, setTotalNumDynamicValue] = useState(null);

  const [underMaintenanceNum, setUnderMaintenanceNum] = useState(null);
  const [inRepairNum, setInRepairNum] = useState(null);
  const [lostNum, setLostNum] = useState(null);
  const [damagedNum, setDamagedNum] = useState(null);

  const [formStateMid, inputHandlerMid, setFormDataMid] = useForm({
    personInChargeId: { value: "" },
    placeValue: { value: "" },
  });

  useEffect(() => {
    let totalItemsNum = formState.inputs.totalItemsNum.value;
    if (totalItemsNum < 1) {
      setTotalNumDynamicValue(1);
    }
    if (totalItemsNum > availableNum) {
      setAvailableNum(availableNum + (totalItemsNum - availableNum));
    } else if (totalItemsNum < availableNum) {
      const { underMaintenanceNum, inRepairNum, lostNum, damagedNum } =
        formState.inputs;
      const unusableTotalNum =
        underMaintenanceNum.value +
        inRepairNum.value +
        lostNum.value +
        damagedNum.value;
      if (totalItemsNum <= unusableTotalNum) {
        setAvailableNum(totalItemsNum);
        setUnderMaintenanceNum(0);
        setInRepairNum(0);
        setLostNum(0);
        setDamagedNum(0);
      } else {
        setAvailableNum(availableNum - (availableNum - totalItemsNum));
      }
    }
  }, [formState.inputs.totalItemsNum.value]);

  useEffect(() => {
    axios
      .get("/api/v1/users/users", {
        params: {
          category: "admins",
          mode: "inventory",
        },
      })
      .then((res) => {
        if (res.data.success) {
          setAdminUsers(res.data.users);
          formState.inputs.personInCharge.value = [
            ...formState.inputs.personInCharge.value,
            ...res.data.users.filter(
              (adminObj) =>
                adminObj.isCustodian && adminObj.isCustodian === true
            ),
          ];
          setIsAdminUsersReady(true);
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Failed to fetch admin users");
        console.error(err);
      });

    axios
      .get("/api/v1/data", {
        params: { dataToFetch: JSON.stringify(["categories", "places"]) },
      })
      .then((res) => {
        if (res.data.success) {
          setCategories(res.data.categories);
          setIsCategoriesReady(true);
          setPlaces(res.data.places);
          setIsPlacesReady(true);
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Failed to fetch categories and places");
        console.error(err);
      });
  }, []);

  useEffect(() => {
    if (isAdminUsersReady && isPlacesReady && isCategoriesReady) {
      setIsFormReady(true);
    }
  }, [isAdminUsersReady, isPlacesReady, isCategoriesReady]);

  const addPersonHandler = () => {
    const personInChargeId = formStateMid.inputs.personInChargeId.value;
    const personInCharge = adminUsers.find(
      (user) => user._id === personInChargeId
    );
    if (personInCharge === selectPerson || !personInCharge) {
      setToast({
        message: "Please select a person",
        icon: "cross",
      });
      return;
    } else {
      setToast(null);
    }

    if (!formState.inputs.personInCharge.value.includes(personInCharge)) {
      formState.inputs.personInCharge.value.push(personInCharge);
      setRender((prev) => !prev);
    }
  };

  const addPlaceHandler = () => {
    const placeValue = formStateMid.inputs.placeValue.value;
    const placeDoc = places.find((place) => place.value === placeValue);
    if (!placeDoc || placeDoc.value === selectPerson) {
      setToast({
        message: "Please select a place",
        icon: "cross",
      });
      return;
    } else {
      setToast(null);
    }

    if (!formState.inputs.placeToFind.value.includes(placeDoc)) {
      formState.inputs.placeToFind.value.push(placeDoc);
      setRender((prev) => !prev);
    }
  };

  const removePersonInListHandler = (id) => {
    formState.inputs.personInCharge.value =
      formState.inputs.personInCharge.value.filter(
        (personDoc) => personDoc._id !== id
      );
    setRender((prev) => !prev);
  };

  const removePlaceFromListHandler = (value) => {
    formState.inputs.placeToFind.value =
      formState.inputs.placeToFind.value.filter(
        (placeDoc) => placeDoc.value !== value
      );
    setRender((prev) => !prev);
  };

  const submitHandler = () => {
    const processedFormState = processFormState(formState.inputs);

    const validationMsg = validateForm(processedFormState);
    if (validationMsg) {
      setToast({ message: validationMsg, icon: "cross" });
      return;
    } else {
      setToast(null);
    }

    processedFormState.placeToFind = processedFormState.placeToFind.map(
      (placeDoc) => placeDoc.value
    );

    processedFormState.availableNum = availableNum;

    console.log("processedFormState", processedFormState);

    axios
      .post("/api/v1/inventory", JSON.stringify(processedFormState), {
        headers: {
          "Content-Type": "application/json",
        },
      })
      .then((res) => {
        if (res.data.success) {
          setToast({ message: res.data.msg, icon: "check", lifetime: 5000 });
          setCustomModal(null);
          setInInventoryListByCategoryMode(false);
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
          if (props.setRefetch) {
            props.setRefetch((prev) => !prev);
          }
        }
      })
      .catch((err) => {
        console.log("Failed to add item");
        console.error(err);
      });
  };

  return (
    <>
      {isFormReady ? (
        <div className="">
          <h3 className="mb-4 text-xl font-medium text-gray-900 ">Add Item</h3>
          <form className="space-y-6">
            <Input
              element="input"
              size="normalEven"
              variant="simple"
              id="item"
              name="item"
              type="text"
              placeholder="Enter item name or model"
              label="Item"
              labelStyle="block mb-2 text-sm font-medium text-gray-900"
              onInput={inputHandler}
            />
            <div>
              <label
                htmlFor="personInCharge"
                className="block text-sm font-medium text-gray-900 mb-2"
              >
                Person in charge
              </label>
              <div className="flex space-x-2 items-center">
                <Select
                  id="personInChargeId"
                  name="personInChargeId"
                  arrayOfData={adminUsers
                    .filter(
                      (personDoc) =>
                        personDoc.role !== "superadmin" &&
                        !personDoc.isCustodian
                    )
                    .map((user) => {
                      return {
                        value: user._id,
                        name: `${user.firstName} ${user.lastName}`,
                      };
                    })}
                  onSelect={inputHandlerMid}
                  label={selectPerson}
                  className="w-auto mt-1"
                  display="inline-block"
                  variant="simple"
                  size="normal2"
                />
                <Button
                  variant="secondary"
                  size="small"
                  type="button"
                  onClick={addPersonHandler}
                  className="w-min h-min"
                >
                  Add
                </Button>
              </div>
              {formState.inputs.personInCharge.value.length !== 0 && (
                <div>
                  <ul className="w-min mt-2 flex flex-col space-y-2">
                    {formState.inputs.personInCharge.value.map(
                      (personDoc, i) => {
                        return (
                          <li
                            key={i}
                            className="flex justify-between items-center"
                          >
                            <span className="text-sm font-light text-gray-900 pr-2 whitespace-nowrap">
                              {personDoc.firstName} {personDoc.lastName}
                              {personDoc.role === "superadmin"
                                ? ` (Superadmin)`
                                : personDoc.isCustodian &&
                                  personDoc.isCustodian === true
                                ? ` (School custodian)`
                                : ``}
                            </span>
                            {(personDoc.isCustodian &&
                              personDoc.isCustodian === true) ||
                            personDoc.role === "superadmin" ? (
                              <></>
                            ) : (
                              <Button
                                variant="danger"
                                size="small"
                                type="button"
                                onClick={() => {
                                  removePersonInListHandler(personDoc._id);
                                }}
                                pill={true}
                                className="text-xs"
                              >
                                x
                              </Button>
                            )}
                          </li>
                        );
                      }
                    )}
                  </ul>
                </div>
              )}
            </div>
            <div>
              <label
                htmlFor="placeToFind"
                className="block text-sm font-medium text-gray-900 mb-2"
              >
                Place to find
              </label>
              <div className="flex space-x-2 items-center">
                <Select
                  id="placeValue"
                  name="placeValue"
                  arrayOfData={places}
                  onSelect={inputHandlerMid}
                  label={selectPlace}
                  className="w-auto mt-1"
                  display="inline-block"
                  variant="simple"
                  size="normal2"
                />
                <Button
                  variant="secondary"
                  size="small"
                  type="button"
                  onClick={addPlaceHandler}
                  className="w-min h-min"
                >
                  Add
                </Button>
              </div>
              {formState.inputs.placeToFind.value.length !== 0 && (
                <div>
                  <ul className="w-min mt-2 flex flex-col space-y-2">
                    {formState.inputs.placeToFind.value.map((placeDoc, i) => {
                      return (
                        <li
                          key={i}
                          className="flex justify-between items-center"
                        >
                          <span className="text-sm font-light text-gray-900 pr-2 whitespace-nowrap">
                            {placeDoc.name}
                          </span>
                          <Button
                            variant="danger"
                            size="small"
                            type="button"
                            onClick={() => {
                              removePlaceFromListHandler(placeDoc.value);
                            }}
                            pill={true}
                            className="text-xs"
                          >
                            x
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
            <div>
              <label
                htmlFor="category"
                className="block text-sm font-medium text-gray-900 mb-2"
              >
                Category
              </label>
              <div className="flex space-x-2 items-center">
                <Select
                  id="category"
                  name="category"
                  arrayOfData={categories}
                  onSelect={inputHandler}
                  label={selectCategory}
                  className="w-auto mt-1"
                  display="inline-block"
                  variant="simple"
                  size="normal2"
                />
              </div>
            </div>
            <div>
              <Input
                element="input"
                id="duration"
                name="duration"
                type="number"
                label={
                  <span className="flex items-center space-x-1">
                    <span className="">Duration (Days)</span>
                    <Tooltip message="Borrowing period of the item" />
                  </span>
                }
                labelStyle="block mb-2 text-sm font-medium text-gray-900"
                onInput={inputHandler}
                size="normalEven"
                variant="simple"
                defaultValue={2}
              />
            </div>
            <div
              className=""
              onFocus={() => {
                setIsStatusFormOpen(true);
              }}
            >
              <Input
                element="input"
                id="totalItemsNum"
                name="totalItemsNum"
                type="number"
                label={
                  <span className="flex items-center space-x-1">
                    <span className="">Total Number</span>
                    <Tooltip message="Total number of items that can be used." />
                  </span>
                }
                labelStyle="block mb-2 text-sm font-medium text-gray-900"
                onInput={inputHandler}
                size="normalEven"
                variant="simple"
                defaultValue={1}
                dynamicValue={totalNumDynamicValue}
              />
            </div>
            <div
              className={`shadow-sm ring-1 ring-gray-300 ring-opacity-50 rounded-lg py-3 px-4 m-2 text-black ${
                isStatusFormOpen ? "" : "hidden"
              }`}
            >
              <h5 className="mb-4 text-sm font-medium text-gray-900">
                Items Status
              </h5>
              <div className="flex flex-col space-y-3">
                <span className="h-[42px] flex items-center space-x-3">
                  <span className="text-sm font-medium text-gray-900 flex space-x-1 items-center w-full">
                    <AiOutlineCheckSquare size={20} />
                    <span>Available</span>
                  </span>
                  <span className="p-[0.625rem] border border-gray-200 text-gray-900 text-sm rounded-lg w-full">
                    {availableNum}
                  </span>
                </span>
                <Input
                  element="input"
                  id="underMaintenanceNum"
                  name="underMaintenanceNum"
                  type="number"
                  label={
                    <span className="flex space-x-1 items-center">
                      <GrHostMaintenance size={20} />
                      <span>Under Maintenance</span>
                    </span>
                  }
                  labelStyle="text-sm font-medium text-gray-900 w-full"
                  onInput={inputHandler}
                  size="normalEven"
                  defaultValue={0}
                  variant="simple"
                  containerClassName="flex w-full items-center justify-between space-x-3"
                  dynamicValue={underMaintenanceNum}
                />
                <Input
                  element="input"
                  id="inRepairNum"
                  name="inRepairNum"
                  type="number"
                  label={
                    <span className="flex space-x-1 items-center">
                      <GiAutoRepair size={20} />
                      <span>In Repair</span>
                    </span>
                  }
                  labelStyle="text-sm font-medium text-gray-900 w-full"
                  onInput={inputHandler}
                  size="normalEven"
                  defaultValue={0}
                  variant="simple"
                  containerClassName="flex w-full items-center justify-between space-x-3"
                  dynamicValue={inRepairNum}
                />
                <Input
                  element="input"
                  id="lostNum"
                  name="lostNum"
                  type="number"
                  label={
                    <span className="flex space-x-1 items-center">
                      <SlMagnifierRemove size={20} />
                      <span>Lost</span>
                    </span>
                  }
                  labelStyle="text-sm font-medium text-gray-900 w-full"
                  onInput={inputHandler}
                  size="normalEven"
                  defaultValue={0}
                  variant="simple"
                  containerClassName="flex w-full items-center justify-between space-x-3"
                  dynamicValue={lostNum}
                />
                <Input
                  element="input"
                  id="damagedNum"
                  name="damagedNum"
                  type="number"
                  label={
                    <span className="flex space-x-1 items-center">
                      <MdBrokenImage size={20} />
                      <span>Damaged</span>
                    </span>
                  }
                  labelStyle="text-sm font-medium text-gray-900 w-full"
                  onInput={inputHandler}
                  size="normalEven"
                  defaultValue={0}
                  variant="simple"
                  containerClassName="flex w-full items-center justify-between space-x-3"
                  dynamicValue={damagedNum}
                />
              </div>
            </div>
            <div>
              <Input
                element="textarea"
                id="description"
                name="description"
                onInput={inputHandler}
                size="normalEven"
                variant="simple"
                label="Description (Optional)"
                labelStyle="block mb-2 text-sm font-medium text-gray-900"
                placeholder="Tell something about the status of the items.
                
- Describe the damages, if there are.
- Details on the exact location.
- Instructions on its usage.
- Additional instructions on how to borrow an item.
- And the like..."
              />
            </div>
            <Button
              variant="blue"
              className="w-full"
              onClick={() => {
                submitHandler();
              }}
            >
              Add Item
            </Button>
          </form>
        </div>
      ) : (
        <Loading bgBehindColor="white" />
      )}
    </>
  );
};

export default AddItem;
