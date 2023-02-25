import React, {useReducer, useEffect, forwardRef} from "react";

const inputReducer = (state, action) => {
    switch (action.type) {case 'CHANGE':
        return {...state, value: action.val};
        default: return state;
    }
}

const Input = (props, ref) => {
    const [inputState, dispatch] = useReducer(inputReducer, {value: ''});

    const {id, onInput} = props;
    const {value} = inputState;

    useEffect(() => {
        if (props.type === 'number') {
            onInput(id, parseInt(value))
        } else {
            onInput(id, value);
        }
    }, [id, onInput, value])

    const changeHandler = event => { dispatch( {type: 'CHANGE', val: event.target.value}); }
    
    const element = props.element === 'input' ? (
        <input id={props.id} name={props.name} type={props.type} placeholder={props.placeholder}
        onChange={changeHandler} value={inputState.value} ref={props.ref}
        />) : (<textarea id={props.id} name={props.name} rows={props.rows || 3} onChange={changeHandler}
        value={inputState.value} ref={ref}
        />
    );

    return (
        <span>
            <label htmlFor={props.id}>{props.label}</label>{element}
        </span>
    );
};

export default forwardRef(Input);
