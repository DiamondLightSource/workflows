import { Button, Modal } from "@mui/material";
import { useState } from "react";


export default function WorkflowListFilter() {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button onClick={() => { setOpen(true); }}>Filter (replace with icon later)</Button>
            <Modal
                open={open}
                onClose={ () => { setOpen(false); }}>
                <p>Filter modal</p>
            </Modal>
        </>
    );
}