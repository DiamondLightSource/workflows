import { Button, FormControl, Modal } from "@mui/material";
import { useState } from "react";
import { WorkflowFilter } from "../../types";

export interface WorkflowListFilterProps {
    filter: WorkflowFilter;
    setFilter: (filter: WorkflowFilter) => void;
}

export default function WorkflowListFilter({filter, setFilter}: WorkflowListFilterProps) {
    const [open, setOpen] = useState(false);

    function onBaseFormChange(event: React.ChangeEvent<HTMLInputElement>) {
        console.log("base form changing");
        const newFilter: WorkflowFilter = {
            ...filter, [event.target.name]: event.target.value
        }
        setFilter(newFilter);
    }

    return (
        <>
            <Button onClick={() => { setOpen(true); }}>Filter (replace with icon later)</Button>
            <Modal
                open={open}
                onClose={ () => { setOpen(false); }}>
                <FormControl>
                    <input 
                        name="template"
                        onChange={onBaseFormChange}
                        value={filter.template}
                        />
                    <input 
                        name="creator"
                        onChange={onBaseFormChange}
                        value={filter.creator}
                        />
                    <select
                        name="workflowStatusFilter"
                        />
                </FormControl>
            </Modal>
        </>
    );
}