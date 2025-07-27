const CurrencyTicker = () => {
  return (
    <div className="w-full flex justify-center mb-4">
      <div className="w-full max-w-sm md:max-w-2xl lg:max-w-4xl">
        <iframe 
          src="//www.exchangerates.org.uk/widget/ER-LRTICKER.php?w=600&s=1&mc=GBP&mbg=F0F0F0&bs=yes&bc=000044&f=verdana&fs=10px&fc=000044&lc=000044&lhc=FE9A00&vc=FE9A00&vcu=008000&vcd=FF0000&" 
          width="100%" 
          height={30} 
          frameBorder={0} 
          scrolling="no" 
          marginWidth={0} 
          marginHeight={0}
          className="w-full rounded-md shadow-sm border border-border"
        />
      </div>
    </div>
  );
};

export default CurrencyTicker;