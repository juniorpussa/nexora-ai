const {quote}=require("./budget.cjs");
for(const sec of [10,15,20,30])console.log(quote(sec,4,2+Math.ceil(sec/1.75)));
