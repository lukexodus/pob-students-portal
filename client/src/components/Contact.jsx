import React from 'react'; //for React and EJX
import Input from './input'; //our Reusable component
import { useForm } from './hook/form-hook';
const Contact = (props) => {
    const [formState, inputHandler] = useForm({
        name: {value: ''},
        email: {value: ''},
        description: {value: ''},
        address: {value: ''},
        number: {value: ''}
    });

    const submitHandler = (event) => { event.preventDefault();
        console.log(formState.inputs);
    }
  return (
     <form onSubmit={submitHandler}>
        <Input id="name" name="name" element="input" type="text" label="Name"
        />
        <Input id="email" name="email" element="input" type="e-mail" label="E-mail"
        />
        <Input id="description" name="description" element="textarea" label="Description"
        />
        <Input id="address" name="address" element="input" type="text" label="Address"
        />
         <Input id="number" name="number" element="input" type="number" label="Number"
        />
        <button type="submit"> SUBMIT</button>
     </form>
  );
}

export default Contact;
