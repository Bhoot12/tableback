import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, MapPin, X } from 'lucide-react';

interface IndianCityEntry {
  name: string;
  state: string;
  aliases?: string[];
  popular?: boolean;
}

const INDIAN_CITIES: IndianCityEntry[] = [
  // Top Metro & Popular Cafe Hubs
  { name: 'Bengaluru', state: 'Karnataka', aliases: ['bangalore', 'blr'], popular: true },
  { name: 'Mumbai', state: 'Maharashtra', aliases: ['bombay', 'bom'], popular: true },
  { name: 'New Delhi', state: 'Delhi', aliases: ['delhi', 'ncr', 'del'], popular: true },
  { name: 'Hyderabad', state: 'Telangana', aliases: ['hyd', 'secunderabad'], popular: true },
  { name: 'Pune', state: 'Maharashtra', aliases: ['poona', 'pnq'], popular: true },
  { name: 'Chennai', state: 'Tamil Nadu', aliases: ['madras', 'maa'], popular: true },
  { name: 'Kolkata', state: 'West Bengal', aliases: ['calcutta', 'ccu'], popular: true },
  { name: 'Ahmedabad', state: 'Gujarat', aliases: ['amdavad', 'amd'], popular: true },
  { name: 'Jaipur', state: 'Rajasthan', aliases: ['pink city', 'jai'], popular: true },
  { name: 'Chandigarh', state: 'Chandigarh', aliases: ['chd', 'tricity'], popular: true },
  { name: 'Gurugram', state: 'Haryana', aliases: ['gurgaon', 'ggn'], popular: true },
  { name: 'Noida', state: 'Uttar Pradesh', aliases: ['greater noida'], popular: true },
  { name: 'Kochi', state: 'Kerala', aliases: ['cochin', 'ernakulam'], popular: true },
  { name: 'Goa', state: 'Goa', aliases: ['panaji', 'panjim', 'anjuna', 'assagao', 'calangute', 'margao'], popular: true },
  { name: 'Indore', state: 'Madhya Pradesh', popular: true },
  { name: 'Lucknow', state: 'Uttar Pradesh', popular: true },
  { name: 'Surat', state: 'Gujarat', popular: true },
  { name: 'Coimbatore', state: 'Tamil Nadu', aliases: ['kovai'], popular: true },
  // Comprehensive All-India Cities & Cafe Towns (A–Z)
  { name: 'Agartala', state: 'Tripura' },
  { name: 'Agra', state: 'Uttar Pradesh' },
  { name: 'Aizawl', state: 'Mizoram' },
  { name: 'Ajmer', state: 'Rajasthan' },
  { name: 'Akola', state: 'Maharashtra' },
  { name: 'Alappuzha', state: 'Kerala', aliases: ['alleppey'] },
  { name: 'Alibag', state: 'Maharashtra', aliases: ['alibaug'] },
  { name: 'Aligarh', state: 'Uttar Pradesh' },
  { name: 'Alwar', state: 'Rajasthan' },
  { name: 'Ambala', state: 'Haryana' },
  { name: 'Amravati', state: 'Maharashtra' },
  { name: 'Amritsar', state: 'Punjab' },
  { name: 'Anand', state: 'Gujarat' },
  { name: 'Anantapur', state: 'Andhra Pradesh' },
  { name: 'Asansol', state: 'West Bengal' },
  { name: 'Aurangabad', state: 'Maharashtra', aliases: ['chhatrapati sambhajinagar', 'sambhajinagar'] },
  { name: 'Ayodhya', state: 'Uttar Pradesh', aliases: ['faizabad'] },
  { name: 'Baddi', state: 'Himachal Pradesh' },
  { name: 'Bareilly', state: 'Uttar Pradesh' },
  { name: 'Bathinda', state: 'Punjab' },
  { name: 'Belagavi', state: 'Karnataka', aliases: ['belgaum'] },
  { name: 'Ballari', state: 'Karnataka', aliases: ['bellary'] },
  { name: 'Berhampur', state: 'Odisha', aliases: ['brahmapur'] },
  { name: 'Bhagalpur', state: 'Bihar' },
  { name: 'Bharatpur', state: 'Rajasthan' },
  { name: 'Bharuch', state: 'Gujarat' },
  { name: 'Bhavnagar', state: 'Gujarat' },
  { name: 'Bhilai', state: 'Chhattisgarh' },
  { name: 'Bhilwara', state: 'Rajasthan' },
  { name: 'Bhiwadi', state: 'Rajasthan' },
  { name: 'Bhiwandi', state: 'Maharashtra' },
  { name: 'Bhopal', state: 'Madhya Pradesh' },
  { name: 'Bhubaneswar', state: 'Odisha', aliases: ['bbsr'] },
  { name: 'Bhuj', state: 'Gujarat' },
  { name: 'Bikaner', state: 'Rajasthan' },
  { name: 'Bilaspur', state: 'Chhattisgarh' },
  { name: 'Bokaro', state: 'Jharkhand' },
  { name: 'Burdwan', state: 'West Bengal', aliases: ['bardhaman'] },
  { name: 'Chikkamagaluru', state: 'Karnataka', aliases: ['chikmagalur'] },
  { name: 'Chittoor', state: 'Andhra Pradesh' },
  { name: 'Coorg', state: 'Karnataka', aliases: ['madikeri', 'kodagu'] },
  { name: 'Cuttack', state: 'Odisha' },
  { name: 'Daman', state: 'Daman and Diu' },
  { name: 'Darbhanga', state: 'Bihar' },
  { name: 'Darjeeling', state: 'West Bengal' },
  { name: 'Davanagere', state: 'Karnataka' },
  { name: 'Dehradun', state: 'Uttarakhand' },
  { name: 'Delhi', state: 'Delhi', aliases: ['old delhi', 'south delhi', 'hauz khas', 'connaught place'] },
  { name: 'Deoghar', state: 'Jharkhand' },
  { name: 'Dewas', state: 'Madhya Pradesh' },
  { name: 'Dhanbad', state: 'Jharkhand' },
  { name: 'Dharamshala', state: 'Himachal Pradesh', aliases: ['mcleodganj', 'mcleod ganj'] },
  { name: 'Dharwad', state: 'Karnataka' },
  { name: 'Dhule', state: 'Maharashtra' },
  { name: 'Dibrugarh', state: 'Assam' },
  { name: 'Dimapur', state: 'Nagaland' },
  { name: 'Dindigul', state: 'Tamil Nadu' },
  { name: 'Diu', state: 'Daman and Diu' },
  { name: 'Durg', state: 'Chhattisgarh' },
  { name: 'Durgapur', state: 'West Bengal' },
  { name: 'Eluru', state: 'Andhra Pradesh' },
  { name: 'Erode', state: 'Tamil Nadu' },
  { name: 'Faridabad', state: 'Haryana' },
  { name: 'Firozabad', state: 'Uttar Pradesh' },
  { name: 'Gandhidham', state: 'Gujarat' },
  { name: 'Gandhinagar', state: 'Gujarat' },
  { name: 'Gangtok', state: 'Sikkim' },
  { name: 'Gaya', state: 'Bihar', aliases: ['bodh gaya'] },
  { name: 'Ghaziabad', state: 'Uttar Pradesh', aliases: ['indirapuram'] },
  { name: 'Gokarna', state: 'Karnataka' },
  { name: 'Gorakhpur', state: 'Uttar Pradesh' },
  { name: 'Greater Noida', state: 'Uttar Pradesh' },
  { name: 'Guntur', state: 'Andhra Pradesh' },
  { name: 'Guwahati', state: 'Assam' },
  { name: 'Gwalior', state: 'Madhya Pradesh' },
  { name: 'Haldwani', state: 'Uttarakhand' },
  { name: 'Hampi', state: 'Karnataka' },
  { name: 'Haridwar', state: 'Uttarakhand' },
  { name: 'Hassan', state: 'Karnataka' },
  { name: 'Hazaribagh', state: 'Jharkhand' },
  { name: 'Hisar', state: 'Haryana' },
  { name: 'Hoshiarpur', state: 'Punjab' },
  { name: 'Hosur', state: 'Tamil Nadu' },
  { name: 'Howrah', state: 'West Bengal' },
  { name: 'Hubballi', state: 'Karnataka', aliases: ['hubli'] },
  { name: 'Imphal', state: 'Manipur' },
  { name: 'Itanagar', state: 'Arunachal Pradesh' },
  { name: 'Jabalpur', state: 'Madhya Pradesh' },
  { name: 'Jaisalmer', state: 'Rajasthan' },
  { name: 'Jalandhar', state: 'Punjab' },
  { name: 'Jalgaon', state: 'Maharashtra' },
  { name: 'Jalna', state: 'Maharashtra' },
  { name: 'Jammu', state: 'Jammu & Kashmir' },
  { name: 'Jamnagar', state: 'Gujarat' },
  { name: 'Jamshedpur', state: 'Jharkhand', aliases: ['tatanagar'] },
  { name: 'Jhansi', state: 'Uttar Pradesh' },
  { name: 'Jodhpur', state: 'Rajasthan' },
  { name: 'Jorhat', state: 'Assam' },
  { name: 'Junagadh', state: 'Gujarat' },
  { name: 'Kadapa', state: 'Andhra Pradesh', aliases: ['cuddapah'] },
  { name: 'Kakinada', state: 'Andhra Pradesh' },
  { name: 'Kalaburagi', state: 'Karnataka', aliases: ['gulbarga'] },
  { name: 'Kalimpong', state: 'West Bengal' },
  { name: 'Kalyan', state: 'Maharashtra', aliases: ['dombivli'] },
  { name: 'Kanchipuram', state: 'Tamil Nadu' },
  { name: 'Kannur', state: 'Kerala', aliases: ['cannanore'] },
  { name: 'Kanpur', state: 'Uttar Pradesh' },
  { name: 'Kanyakumari', state: 'Tamil Nadu' },
  { name: 'Karimnagar', state: 'Telangana' },
  { name: 'Karnal', state: 'Haryana' },
  { name: 'Karur', state: 'Tamil Nadu' },
  { name: 'Kasol', state: 'Himachal Pradesh' },
  { name: 'Katni', state: 'Madhya Pradesh' },
  { name: 'Khammam', state: 'Telangana' },
  { name: 'Kharagpur', state: 'West Bengal' },
  { name: 'Kodaikanal', state: 'Tamil Nadu' },
  { name: 'Kohima', state: 'Nagaland' },
  { name: 'Kolhapur', state: 'Maharashtra' },
  { name: 'Kollam', state: 'Kerala', aliases: ['quilon'] },
  { name: 'Korba', state: 'Chhattisgarh' },
  { name: 'Kota', state: 'Rajasthan' },
  { name: 'Kottayam', state: 'Kerala' },
  { name: 'Kozhikode', state: 'Kerala', aliases: ['calicut'] },
  { name: 'Kullu', state: 'Himachal Pradesh' },
  { name: 'Kumbakonam', state: 'Tamil Nadu' },
  { name: 'Kurnool', state: 'Andhra Pradesh' },
  { name: 'Kurukshetra', state: 'Haryana' },
  { name: 'Latur', state: 'Maharashtra' },
  { name: 'Leh', state: 'Ladakh', aliases: ['ladakh'] },
  { name: 'Lonavala', state: 'Maharashtra', aliases: ['khandala'] },
  { name: 'Ludhiana', state: 'Punjab' },
  { name: 'Madurai', state: 'Tamil Nadu' },
  { name: 'Mahabaleshwar', state: 'Maharashtra' },
  { name: 'Malappuram', state: 'Kerala' },
  { name: 'Manali', state: 'Himachal Pradesh' },
  { name: 'Mangaluru', state: 'Karnataka', aliases: ['mangalore'] },
  { name: 'Manipal', state: 'Karnataka', aliases: ['udupi'] },
  { name: 'Margao', state: 'Goa', aliases: ['madgaon'] },
  { name: 'Mathura', state: 'Uttar Pradesh', aliases: ['vrindavan'] },
  { name: 'Meerut', state: 'Uttar Pradesh' },
  { name: 'Mehsana', state: 'Gujarat' },
  { name: 'Mira-Bhayandar', state: 'Maharashtra' },
  { name: 'Mirzapur', state: 'Uttar Pradesh' },
  { name: 'Mohali', state: 'Punjab', aliases: ['sahibzada ajit singh nagar'] },
  { name: 'Moradabad', state: 'Uttar Pradesh' },
  { name: 'Morbi', state: 'Gujarat' },
  { name: 'Mount Abu', state: 'Rajasthan' },
  { name: 'Munnar', state: 'Kerala' },
  { name: 'Mussoorie', state: 'Uttarakhand' },
  { name: 'Muzaffarnagar', state: 'Uttar Pradesh' },
  { name: 'Muzaffarpur', state: 'Bihar' },
  { name: 'Mysuru', state: 'Karnataka', aliases: ['mysore'] },
  { name: 'Nadiad', state: 'Gujarat' },
  { name: 'Nagercoil', state: 'Tamil Nadu' },
  { name: 'Nagpur', state: 'Maharashtra' },
  { name: 'Nainital', state: 'Uttarakhand' },
  { name: 'Nanded', state: 'Maharashtra' },
  { name: 'Nashik', state: 'Maharashtra', aliases: ['nasik'] },
  { name: 'Navi Mumbai', state: 'Maharashtra', aliases: ['vashi', 'kharghar', 'nerul'] },
  { name: 'Navsari', state: 'Gujarat' },
  { name: 'Nellore', state: 'Andhra Pradesh' },
  { name: 'Nizamabad', state: 'Telangana' },
  { name: 'Ooty', state: 'Tamil Nadu', aliases: ['udhagamandalam'] },
  { name: 'Pali', state: 'Rajasthan' },
  { name: 'Palakkad', state: 'Kerala', aliases: ['palghat'] },
  { name: 'Panaji', state: 'Goa', aliases: ['panjim'] },
  { name: 'Panchkula', state: 'Haryana' },
  { name: 'Panipat', state: 'Haryana' },
  { name: 'Panvel', state: 'Maharashtra' },
  { name: 'Parbhani', state: 'Maharashtra' },
  { name: 'Pathankot', state: 'Punjab' },
  { name: 'Patiala', state: 'Punjab' },
  { name: 'Patna', state: 'Bihar' },
  { name: 'Pimpri-Chinchwad', state: 'Maharashtra', aliases: ['pcmc'] },
  { name: 'Pollachi', state: 'Tamil Nadu' },
  { name: 'Pondicherry', state: 'Puducherry', aliases: ['puducherry', 'pondy'] },
  { name: 'Porbandar', state: 'Gujarat' },
  { name: 'Port Blair', state: 'Andaman & Nicobar', aliases: ['sri vijaya puram'] },
  { name: 'Prayagraj', state: 'Uttar Pradesh', aliases: ['allahabad'] },
  { name: 'Puri', state: 'Odisha' },
  { name: 'Purnia', state: 'Bihar' },
  { name: 'Pushkar', state: 'Rajasthan' },
  { name: 'Raichur', state: 'Karnataka' },
  { name: 'Raipur', state: 'Chhattisgarh' },
  { name: 'Rajahmundry', state: 'Andhra Pradesh', aliases: ['rajamahendravaram'] },
  { name: 'Rajkot', state: 'Gujarat' },
  { name: 'Rampur', state: 'Uttar Pradesh' },
  { name: 'Ranchi', state: 'Jharkhand' },
  { name: 'Ratlam', state: 'Madhya Pradesh' },
  { name: 'Ratnagiri', state: 'Maharashtra' },
  { name: 'Rewa', state: 'Madhya Pradesh' },
  { name: 'Rewari', state: 'Haryana' },
  { name: 'Rishikesh', state: 'Uttarakhand' },
  { name: 'Rohtak', state: 'Haryana' },
  { name: 'Roorkee', state: 'Uttarakhand' },
  { name: 'Rourkela', state: 'Odisha' },
  { name: 'Sagar', state: 'Madhya Pradesh' },
  { name: 'Saharanpur', state: 'Uttar Pradesh' },
  { name: 'Salem', state: 'Tamil Nadu' },
  { name: 'Sambalpur', state: 'Odisha' },
  { name: 'Sangli', state: 'Maharashtra' },
  { name: 'Satara', state: 'Maharashtra' },
  { name: 'Satna', state: 'Madhya Pradesh' },
  { name: 'Secunderabad', state: 'Telangana' },
  { name: 'Shillong', state: 'Meghalaya' },
  { name: 'Shimla', state: 'Himachal Pradesh', aliases: ['simla'] },
  { name: 'Shivamogga', state: 'Karnataka', aliases: ['shimoga'] },
  { name: 'Sikar', state: 'Rajasthan' },
  { name: 'Silchar', state: 'Assam' },
  { name: 'Siliguri', state: 'West Bengal' },
  { name: 'Silvassa', state: 'Dadra & Nagar Haveli' },
  { name: 'Singrauli', state: 'Madhya Pradesh' },
  { name: 'Sirsa', state: 'Haryana' },
  { name: 'Solan', state: 'Himachal Pradesh' },
  { name: 'Solapur', state: 'Maharashtra' },
  { name: 'Sonipat', state: 'Haryana' },
  { name: 'Srinagar', state: 'Jammu & Kashmir' },
  { name: 'Tezpur', state: 'Assam' },
  { name: 'Thane', state: 'Maharashtra' },
  { name: 'Thanjavur', state: 'Tamil Nadu', aliases: ['tanjore'] },
  { name: 'Thiruvananthapuram', state: 'Kerala', aliases: ['trivandrum', 'tvm'] },
  { name: 'Thoothukudi', state: 'Tamil Nadu', aliases: ['tuticorin'] },
  { name: 'Thrissur', state: 'Kerala', aliases: ['trichur'] },
  { name: 'Tinsukia', state: 'Assam' },
  { name: 'Tiruchirappalli', state: 'Tamil Nadu', aliases: ['trichy'] },
  { name: 'Tirunelveli', state: 'Tamil Nadu' },
  { name: 'Tirupati', state: 'Andhra Pradesh' },
  { name: 'Tiruppur', state: 'Tamil Nadu', aliases: ['tirupur'] },
  { name: 'Tumakuru', state: 'Karnataka', aliases: ['tumkur'] },
  { name: 'Udaipur', state: 'Rajasthan' },
  { name: 'Udupi', state: 'Karnataka' },
  { name: 'Ujjain', state: 'Madhya Pradesh' },
  { name: 'Ulhasnagar', state: 'Maharashtra' },
  { name: 'Vadodara', state: 'Gujarat', aliases: ['baroda'] },
  { name: 'Valsad', state: 'Gujarat' },
  { name: 'Vapi', state: 'Gujarat' },
  { name: 'Varanasi', state: 'Uttar Pradesh', aliases: ['banaras', 'benaras', 'kashi'] },
  { name: 'Varkala', state: 'Kerala' },
  { name: 'Vasai-Virar', state: 'Maharashtra' },
  { name: 'Vasco da Gama', state: 'Goa' },
  { name: 'Vellore', state: 'Tamil Nadu' },
  { name: 'Vijayawada', state: 'Andhra Pradesh' },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', aliases: ['vizag', 'waltair'] },
  { name: 'Warangal', state: 'Telangana' },
  { name: 'Wayanad', state: 'Kerala' },
  { name: 'Yamunanagar', state: 'Haryana' },
  { name: 'Yavatmal', state: 'Maharashtra' },
  { name: 'Zirakpur', state: 'Punjab' },
];

interface CityAutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  ariaLabel?: string;
}

export const CityAutocompleteInput: React.FC<CityAutocompleteInputProps> = ({
  value,
  onChange,
  placeholder = 'Select or type an Indian city (e.g. Bengaluru)',
  required = false,
  className = '',
  ariaLabel = 'City or area',
}) => {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; flipUp: boolean }>({
    top: 0,
    left: 0,
    width: 260,
    flipUp: false,
  });

  const inputRef = useRef<HTMLInputElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const listId = useId();

  // Support both "Bengaluru" and "Indiranagar, Ben..." (matching the segment after the last comma)
  const { prefixPart, query } = useMemo(() => {
    const idx = value.lastIndexOf(',');
    if (idx !== -1) {
      return {
        prefixPart: value.slice(0, idx + 1).trim(),
        query: value.slice(idx + 1).trim().toLowerCase(),
      };
    }
    return {
      prefixPart: '',
      query: value.trim().toLowerCase(),
    };
  }, [value]);

  const suggestions = useMemo(() => {
    if (!query) {
      return INDIAN_CITIES.filter((c) => c.popular).slice(0, 12);
    }

    const startsName: IndianCityEntry[] = [];
    const startsAlias: IndianCityEntry[] = [];
    const includesNameOrAlias: IndianCityEntry[] = [];
    const includesState: IndianCityEntry[] = [];

    for (const c of INDIAN_CITIES) {
      const nameL = c.name.toLowerCase();
      const stateL = c.state.toLowerCase();
      const aliases = c.aliases || [];

      if (nameL.startsWith(query)) {
        startsName.push(c);
      } else if (aliases.some((a) => a.startsWith(query))) {
        startsAlias.push(c);
      } else if (nameL.includes(query) || aliases.some((a) => a.includes(query))) {
        includesNameOrAlias.push(c);
      } else if (stateL.includes(query)) {
        includesState.push(c);
      }
    }

    return [...startsName, ...startsAlias, ...includesNameOrAlias, ...includesState].slice(0, 10);
  }, [query]);

  const updatePosition = () => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estHeight = Math.min(280, Math.max(120, suggestions.length * 46 + 40));
    const spaceBelow = window.innerHeight - rect.bottom - 10;
    const flipUp = spaceBelow < estHeight && rect.top > spaceBelow;
    const width = Math.min(window.innerWidth - 20, Math.max(rect.width, 240));
    const left = Math.max(10, Math.min(rect.left, window.innerWidth - width - 10));
    setPos({
      top: flipUp ? rect.top - 6 : rect.bottom + 6,
      left,
      width,
      flipUp,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, suggestions.length, value]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (wrapRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return;
      updatePosition();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  const pick = (entry: IndianCityEntry) => {
    const formatted = prefixPart ? `${prefixPart} ${entry.name}` : entry.name;
    onChange(formatted);
    setOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          autoComplete="off"
          spellCheck={false}
          aria-label={ariaLabel}
          required={required}
          placeholder={placeholder}
          value={value}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              e.preventDefault();
              setOpen(true);
              return;
            }
            if (!open) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIdx((i) => Math.min(Math.max(0, suggestions.length - 1), i + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIdx((i) => Math.max(0, i - 1));
            } else if (e.key === 'Enter' && suggestions[activeIdx]) {
              e.preventDefault();
              pick(suggestions[activeIdx]);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setOpen(false);
            }
          }}
          className={`tb-input pr-14 ${className}`}
        />

        <div className="absolute right-2 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Clear city"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange('');
                setOpen(true);
                inputRef.current?.focus();
              }}
              className="rounded-lg p-1 text-[#64746C] hover:bg-[#EEF1EC] hover:text-[#0D241C]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Toggle Indian cities list"
            onMouseDown={(e) => {
              e.preventDefault();
              setOpen((v) => !v);
              inputRef.current?.focus();
            }}
            className="rounded-lg p-1 text-[#465850] hover:bg-[#EEF1EC] hover:text-[#0D241C]"
          >
            <ChevronDown className={`h-4 w-4 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} strokeWidth={2} />
          </button>
        </div>
      </div>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            style={{
              position: 'fixed',
              top: pos.flipUp ? undefined : pos.top,
              bottom: pos.flipUp ? window.innerHeight - pos.top : undefined,
              left: pos.left,
              width: pos.width,
              zIndex: 9999,
            }}
            className="anim-dropdown-in max-h-72 overflow-y-auto rounded-2xl border border-[#D7DDD5] bg-white p-1.5 shadow-[0_20px_50px_-16px_rgba(13,36,28,0.28)]"
          >
            <div className="flex items-center justify-between px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-[#465850]">
              <span>{query ? 'Matching Indian Cities' : 'Popular Indian Cities'}</span>
              <span className="font-normal text-[#64746C]">250+ cities</span>
            </div>

            {suggestions.length === 0 ? (
              <div className="px-3 py-3 text-xs text-[#465850]">
                No built-in city matched “{value.trim()}” — press Tab or keep typing to use your custom area name.
              </div>
            ) : (
              suggestions.map((entry, idx) => (
                <button
                  key={`${entry.name}-${entry.state}`}
                  type="button"
                  role="option"
                  aria-selected={idx === activeIdx}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(entry);
                  }}
                  onClick={() => pick(entry)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition ${
                    idx === activeIdx
                      ? 'bg-[#EEF1EC] font-semibold text-[#0D241C]'
                      : 'text-[#0D241C] hover:bg-[#F6F8F7]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D94F2A]" strokeWidth={1.85} />
                    <span className="truncate">
                      {prefixPart ? `${prefixPart} ${entry.name}` : entry.name}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] font-normal text-[#64746C]">{entry.state}</span>
                </button>
              ))
            )}
          </div>,
          document.body
        )}
    </div>
  );
};
