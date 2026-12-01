import { Component } from "@angular/core";
import { FormControl, FormGroup } from "@angular/forms";

enum SendState {
    Init,
    Pending,
    Sent,
    Error
}

@Component ({
    templateUrl: './contact.html',
    styleUrls: ['./style.scss']
})
export class ContactPage {
    public form = new FormGroup({

        name: new FormControl(''),
        company: new FormControl(''),
        phone: new FormControl(''),
        email: new FormControl(''),
        message: new FormControl(''),
        // Hidden field that only bots fill in.
        website: new FormControl('')
    })

    public SendState = SendState;
    public state  = SendState.Init;

    public async onSubmit() {
        this.state = SendState.Pending;

        try {
            await this.sendMail(this.form.value);
        } catch (err) {
            this.state = SendState.Error;
            return;
        }

        this.state = SendState.Sent;
    }

    private async sendMail(data:any) {
        const res = await fetch('https://astridpolart.com/api/contact', {
            method: 'POST',
            body: JSON.stringify(data),
            headers: {
                'content-type': 'application/json'
            }
        });

        if (!res.ok) {
            throw new Error(`Contact form failed: ${res.status}`);
        }
    }
}