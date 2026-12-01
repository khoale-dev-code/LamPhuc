import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateBooking} from '../lib/booking-validation.ts';
const valid={name:'Sample Customer',email:'sample@example.com',kind:'Fashion',date:'2027-01-15',message:'A fashion editorial shoot.',website:''};
test('valid booking is normalized and accepted',()=>{
  assert.deepEqual(validateBooking({...valid,name:'  Sample Customer  '}),{name:'Sample Customer',email:'sample@example.com',kind:'Fashion',date:'2027-01-15',message:'A fashion editorial shoot.'});
});
test('optional date is null',()=>assert.equal(validateBooking({...valid,date:''}).date,null));
test('invalid requests are rejected',()=>{
  for(const value of [null,[],{}, {...valid,email:'invalid'}, {...valid,kind:'invalid'}, {...valid,date:'2027-02-30'}, {...valid,message:'short'}, {...valid,message:'x'.repeat(2001)}, {...valid,website:'bot'}])assert.equal(validateBooking(value),null);
});
