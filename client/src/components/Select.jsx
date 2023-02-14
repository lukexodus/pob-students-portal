import React, {useReducer, useEffect} from "react";

const inputReducer = (state, action) => {
    switch (action.type) {case 'CHANGE':
        return {...state, value: action.val};
        default: return state;
    }
}

const Select = (props) => {
    const [selectState, dispatch] = useReducer(inputReducer, {value: 'student'});

    const {id, onSelect} = props;
    const {value} = selectState;

    useEffect(() => { onSelect(id, value)}, [id, onSelect, value])

    const changeHandler = event => { dispatch( {type: 'CHANGE', val: event.target.value}); }

    let options = props.arrayOfData.map((item, i) =>
        <option key={i} value={item[0]}>
            {item[1]}
        </option>
    );

    return (
        <div>
            <select id={props.id} name={props.name} onChange={changeHandler} value={selectState.value}>
                <option>{props.label}</option>
                {options}
           </select>
        </div>
    );
};

export default Select;
