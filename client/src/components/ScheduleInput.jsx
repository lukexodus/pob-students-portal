import React, { useState } from 'react'
import axios from 'axios';
import Input from './Input';
import Button from './Button';
import Select from './Select';
import { useForm, processFormState } from './hooks/form-hook'
import { useStateContext } from './contexts/StateContext';

const weekdays = [['monday', 'Monday'], ['tuesday', 'Tuesday'], ['wednesday', 'Wednesday'], ['thursday', 'Thursday'], ['friday', 'Friday'], ['saturday', 'Saturday'], ['sunday', 'Sunday']];
const weekdayText = "Select Weekday";

const ScheduleInput = () => {
    const [validationMsg, setValidationMsg] = useState('');
    const [isStateReady, setIsStateReady] = useState(false);
    const [state, setState] = useState(null);

    const { getConfigPromise } = useStateContext();

    getConfigPromise().then(state => {
      setState(state);
      setIsStateReady(true);
    })

    const [formState, inputHandler] = useForm({
        fromTime: { value: ''},
        weekday: { value: '' },
        toTime: { value: ''},
    })

    const submitSchedule = () => {
      if (isStateReady) {
        if (
            !formState.inputs.fromTime.value ||
            !formState.inputs.toTime.value ||
            !formState.inputs.weekday.value ||
            formState.inputs.weekday.value === weekdayText
          ) {
          setValidationMsg('Please input both the "from" time and the "to" time and include the weekdays.')
          return
        }

        console.log(formState.inputs);
        setValidationMsg('');

        axios.post('/api/v1/schedule', {schedule: processFormState(formState), section: state.class.section, subject: state.class.subject})
          .then(res => {
            setValidationMsg(res.data.msg);
          })
          .catch(error => {
              console.error(error);
          });
      } else {
        setValidationMsg('Processing user data... Please try again.')
      }
    }

    return (

    <div>
      <span>{validationMsg}</span><br/>
      <Select id="weekday" name="weekday" label={weekdayText} arrayOfData={weekdays} onSelect={inputHandler} />
      <Input element="input" type="time" id="fromTime" name="fromTime" label="From"
      required onInput={inputHandler}></Input>
      <Input element="input" type="time" id="toTime" name="toTime" label="To"
      required onInput={inputHandler}></Input>
      <Button type="button" variant="primary" size="small" onClick={submitSchedule} >
        Add Schedule
      </Button>
    </div>

    )
}

export default ScheduleInput
