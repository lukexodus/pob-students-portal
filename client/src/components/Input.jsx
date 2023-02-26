import React, {useReducer, useEffect, forwardRef} from "react";
import { cls } from '../utils/utils'

const classes = {
    base: 'focus:outline-none transition ease-in-out duration-300 rounded-md bg-gray-200 text-gray-900',
    disabled: 'opacity-50 cursor-not-allowed',
    pill: 'rounded-full',
    size: {
        small: 'px-2 py-1 text-sm',
        normal: 'px-4 py-2',
        large: 'px-8 py-3 text-lg'
    },
}

const inputReducer = (state, action) => {
    switch (action.type) {
        case 'CHANGE':
            return {...state, value: action.val};
        default: 
            return state;
    }
}

const Input = ({
    children,
    className,
    size = 'small',
    pill,
    disabled = false,
    display = 'block',
    width = 'w-full',
    labelPosition = 'left',
    ...props
}, ref) => {
    let defaultValue;
    switch (props.type) {
        case "checkbox":
            defaultValue = props.checked;
            break
        case "number":
            defaultValue = 0;
            break
        default:
            defaultValue = '';
    }
    const [inputState, dispatch] = useReducer(inputReducer, {value: defaultValue});

    const {id, onInput, checked} = props;
    const {value} = inputState;

    // update the state of this component
    let onChangeHandler = event => { dispatch( {type: 'CHANGE', val: event.target.value}); }

    if (props.type === 'checkbox') {
        onChangeHandler = event => { dispatch( {type: 'CHANGE', val: event.target.checked}); }
    }

    // update the state of the form outside
    useEffect(() => {
        if (props.type === 'number') {
            onInput(id, parseInt(value))
        } else {
            onInput(id, value);
        }
    }, [id, onInput, value, checked])
    
    const element = props.element === 'input' ? (
        <input id={props.id} name={props.name} type={props.type} placeholder={props.placeholder}
        onChange={onChangeHandler} value={inputState.value} ref={props.ref} disabled={disabled} onClick={props.onClick} checked={props.checked}
        className={cls(`
            ${classes.base}
            ${classes.size[size]}
            ${pill && classes.pill}
            ${disabled && classes.disabled}
            ${display}
            ${className}
        `)}
        />) : (<textarea id={props.id} name={props.name} rows={props.rows || 3} placeholder={props.placeholder} onChange={onChangeHandler}
        value={inputState.value} ref={ref} disabled={disabled} onClick={props.onClick}
        className={cls(`
            ${classes.base}
            ${classes.size[size]}
            ${pill && classes.pill}
            ${disabled && classes.disabled}
            ${display}
            ${className}
        `)}
        />
    );

    const label = (<label htmlFor={props.id}>{props.label}</label>);

    return (
        <span className={`${display} ${width} my-2 items-center flex justify-between`} >
            {props.label && labelPosition === 'left' ? (label) : ''}{element}{props.label && labelPosition === 'right' ? (label) : ''}
        </span>
    );
};

export default forwardRef(Input);
