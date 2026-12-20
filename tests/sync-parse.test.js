const fs=require('fs'); const src=fs.readFileSync(process.argv[2],'utf8');
const Utilities={formatDate:(d)=>d.toISOString().slice(0,10)};
const fn=new Function('Utilities',src.slice(src.indexOf('function parse_'),src.indexOf('function syncAlerts'))+';return parse_;')(Utilities);
const M=(subj,body)=>({getSubject:()=>subj,getPlainBody:()=>body,getDate:()=>new Date('2026-12-19T05:16:07Z'),getId:()=>'x'});
const cases=[
 ['Transaction alert for your ICICI Bank Credit Card',"ICICI Bank Online\n| |\n| Dear Customer, Your ICICI Bank Credit Card XX6013 has been used for a transaction of INR 2,353.00 on Dec 19, 2026 at 10:46:00. Info: AMAZON. The Available Credit Limit on your card is INR 6,83,149.85 and Total Credit Limit is INR 7,30,000.00. In case you have not done this transaction, to report it please call. Never share your OTP, URN, CVV or passwords with anyone",[2353,'AMAZON']],
 ['Transaction alert for your ICICI Bank debit card',"Dear Customer,\n\nGreetings from ICICI Bank.\n\nA purchase of Rs. 619.00 has been made using your Debit Card linked to ICICI Bank Account XX247 on 14-Dec-26. Info: MPS*URC HQ PASC.\n\nThe Available Balance in your account is Rs. 6,63,875.10.\n\nIn case you have not done this transaction... NEVER SHARE your Card number, CVV, PIN, OTP",[619,'MPS*URC HQ PASC']],
 ['Transaction Success notification for Standing Instruction on your ICICI Bank Credit Card',"We have successfully processed your payment of INR 1950.00 towards Google Play - Content Purchase Services, with Standing Instruction YRLEhsxXgm, on 12/12/2026, through your ICICI Bank Credit Card 2034. Click here to manage your",[1950,'Google Play - Content Purchase Services']],
 ['Transaction Success notification for Standing Instruction on your ICICI Bank Credit Card',"We have successfully processed your payment of USD 13.98 towards OpenRouterInc, with Standing Instruction YRgB4Lvpzj, on 18/12/2026, through your ICICI Bank Credit Card 2034. Click here",null],
 ['Upcoming payment notification: Standing Instructions on your ICICI Bank Credit Card',"Your payment of INR 1999.00 towards OpenAILLC through Standing Instruction Ye1AxYVEZ6 is due on 12/12/2026 and will be debited from your ICICI Bank Credit Card 2034. Click here to cancel",null],
 ['Successful registration of Standing Instructions on your ICICI Bank Credit Card',"We have successfully registered the Standing Instruction on your ICICI Bank Credit Card 6013 as per the following details: Merchant Name: Amazon Maximum Amount: INR. 1499.00",null],
 ['Declined: Transaction alert for your ICICI Bank Debit Card',"A transaction of INR 619.00 on your ICICI Bank Debit Card XX4200 was declined due to Tap & Pay",null],
 ['Transaction alert',"Dear Customer, Your ICICI Bank Account XX247 has been debited with INR 350.00 on 05-Dec-26. Info: UPI/534/ZOMATO. The Available Balance is INR 1,000.",[350,'UPI/534/ZOMATO']],
 ['Transaction alert',"Dear Customer, Your ICICI Bank Account XX247 has been credited with INR 5,000.00 on 05-Dec-26. Info: NEFT salary.",null],
 ['Payment received',"Thank you for the payment of INR 20,000 towards your credit card",null],
];
let ok=0; cases.forEach(([s,b,exp],i)=>{const r=fn(M(s,b)); const got=r?[r[2],r[3]]:null; const pass=JSON.stringify(got)===JSON.stringify(exp); if(pass) ok++; else console.log('FAIL',i,got,exp);});
console.log(ok+'/'+cases.length);
