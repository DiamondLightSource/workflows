import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  Checkbox,
  Divider,
  FormControl,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
  type SelectChangeEvent,
} from "@mui/material";

export interface TemplateFilterProps {
  label?: string;
  emptyLabel?: string;
  filterValues: string[];
  selectedValues: string[];
  onChange: (selectedValues: string[]) => void;
}

const CLEAR_ALL_VALUE = "__clear_all__";

const TemplateFilter = ({
  label = "Science Group",
  emptyLabel = "All",
  filterValues,
  selectedValues,
  onChange,
}: TemplateFilterProps) => {
  const id = useId();
  const labelId = `${id}-label`;

  const selectRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);

  useLayoutEffect(() => {
    const element = selectRef.current;
    if (!element) return;

    const observer = new ResizeObserver(() => {
      setAvailableWidth(element.clientWidth);
    });

    observer.observe(element);
    setAvailableWidth(element.clientWidth);

    return () => {
      observer.disconnect();
    };
  }, []);

  const handleChange = (event: SelectChangeEvent<string[]>) => {
    const value = event.target.value;

    const selected = typeof value === "string" ? value.split(",") : value;

    if (selected.includes(CLEAR_ALL_VALUE)) {
      onChange([]);
      return;
    }

    onChange(selected);
  };

  const renderSelectedValues = (selected: string[]) => {
    if (selected.length === 0) {
      return emptyLabel;
    }

    if (selected.length === 1) {
      return selected[0];
    }

    if (!availableWidth) {
      return `${selected[0]} +${String(selected.length - 1)} more`;
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) {
      return `${selected[0]} +${String(selected.length - 1)} more`;
    }

    context.font = "16px Roboto";

    const fits = (text: string) =>
      context.measureText(text).width <= availableWidth - 48;

    for (let count = selected.length; count >= 1; count--) {
      const visible = selected.slice(0, count).join(", ");
      const remaining = selected.length - count;

      const text =
        remaining > 0 ? `${visible} +${String(remaining)} more` : visible;

      if (fits(text)) {
        return text;
      }
    }

    return `${selected[0]} +${String(selected.length - 1)} more`;
  };

  return (
    <FormControl fullWidth variant="outlined">
      <InputLabel id={labelId} shrink>
        {label}
      </InputLabel>

      <Select
        ref={selectRef}
        labelId={labelId}
        id={id}
        multiple
        displayEmpty
        value={selectedValues}
        onChange={handleChange}
        label={label}
        renderValue={renderSelectedValues}
        sx={{
          borderRadius: "4px",
          backgroundColor: "transparent",
        }}
      >
        <MenuItem
          value={CLEAR_ALL_VALUE}
          disabled={selectedValues.length === 0}
        >
          Clear all
        </MenuItem>

        <Divider />

        {filterValues.map((value) => (
          <MenuItem key={value} value={value}>
            <Checkbox checked={selectedValues.includes(value)} />
            <ListItemText primary={value} />
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};

export default TemplateFilter;
