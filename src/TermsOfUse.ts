//Contain TermsOfUse and TermsOfUseView classes: the terms of use of the Faust online compilation service

import { Utilitary } from "./Utilitary";

/********************************************************************
**********************  TERMS OF USE OF FAUSTWEB  *******************
********************************************************************/

// Every upload of code to the compilation service first calls TermsOfUse.confirm():
// the terms are shown with Decline and Accept until the user accepts them, then
// never again for the same version. TermsOfUse.show() shows them for reading only.
// The text is the one of the current language, in the resources files.
export class TermsOfUse {
    // localStorage key of the accepted version, next to the 'FaustPlayground' key of the saved scenes
    static storageKey: string = "FaustPlaygroundTermsOfUse";
    // Version of the terms: the date of their text. Change it when the text
    // changes in the resources files, so that every user accepts the new one.
    static version: string = "2026-12-07";

    // The dialog on screen, if any
    static current: TermsOfUse | null = null;

    termsOfUseView: TermsOfUseView;
    termsOfUseContainer?: HTMLElement;
    // Settles the pending confirm(), if any
    settle: ((accepted: boolean) => void) | null;
    keydownHandler: (e: KeyboardEvent) => void;

    //--- true when the current version of the terms was accepted.
    // When browser storage is blocked, nothing is remembered and the terms are asked again.
    static isAccepted(): boolean {
        try {
            return localStorage.getItem(TermsOfUse.storageKey) == TermsOfUse.version;
        } catch (e) {
            return false;
        }
    }

    //--- Records that the current version of the terms was accepted, when storage allows it.
    static accept() {
        try {
            localStorage.setItem(TermsOfUse.storageKey, TermsOfUse.version);
        } catch (e) {
        }
    }

    //--- Asks the user to accept the terms before code is sent to the compilation service.
    // Resolves true when the current terms were accepted, now or before,
    // false when the user declined or closed them: then nothing must be sent.
    static confirm(): Promise<boolean> {
        if (TermsOfUse.isAccepted()) {
            return Promise.resolve(true);
        }
        return new Promise((resolve) => { TermsOfUse.open(resolve) });
    }

    //--- Shows the terms for reading only, with a Close button.
    static show() {
        TermsOfUse.open(null);
    }

    // A dialog already on screen is closed first: a pending confirm() is declined.
    static open(settle: ((accepted: boolean) => void) | null) {
        if (TermsOfUse.current != null) {
            TermsOfUse.current.close(false);
        }
        TermsOfUse.current = new TermsOfUse(settle);
    }

    constructor(settle: ((accepted: boolean) => void) | null) {
        this.settle = settle;
        this.termsOfUseView = new TermsOfUseView();
        this.termsOfUseContainer = this.termsOfUseView.init(settle != null);

        this.termsOfUseView.closeButton.addEventListener("click", () => { this.close(false) });
        if (settle != null) {
            this.termsOfUseView.declineButton.addEventListener("click", () => { this.close(false) });
            this.termsOfUseView.acceptButton.addEventListener("click", () => { TermsOfUse.accept(); this.close(true) });
        } else {
            this.termsOfUseView.readCloseButton.addEventListener("click", () => { this.close(false) });
        }
        // Click outside the dialog: closed, therefore declined
        this.termsOfUseContainer.addEventListener("click", (e: Event) => { if (e.target == this.termsOfUseContainer) { this.close(false) } });
        this.keydownHandler = (e: KeyboardEvent) => { if (e.key == "Escape") { this.close(false) } };
        document.addEventListener("keydown", this.keydownHandler);

        document.getElementsByTagName("body")[0].appendChild(this.termsOfUseContainer);
        this.termsOfUseView.focusButton.focus();
    }

    //--- Closes the dialog and settles the pending confirm(), once.
    // The answer is given as the closing starts, so that a dialog being closed
    // can never answer a later request.
    close(accepted: boolean) {
        var settle = this.settle;
        this.settle = null;
        document.removeEventListener("keydown", this.keydownHandler);
        if (this.termsOfUseContainer != undefined) {
            this.termsOfUseContainer.remove();
            delete this.termsOfUseContainer;
        }
        if (TermsOfUse.current == this) {
            TermsOfUse.current = null;
        }
        if (settle != null) {
            settle(accepted);
        }
    }
}

class TermsOfUseView {
    closeButton: HTMLElement;
    declineButton: HTMLButtonElement;
    acceptButton: HTMLButtonElement;
    readCloseButton: HTMLButtonElement;
    // The button that has the focus when the dialog opens
    focusButton: HTMLButtonElement;

    //--- Builds the overlay and its dialog; with Decline and Accept when an answer
    // is awaited (asking), with Close only when the terms are shown for reading.
    init(asking: boolean): HTMLElement {
        var overlay = document.createElement("div");
        overlay.id = "termsOfUseOverlay";

        var dialog = document.createElement("div");
        dialog.id = "termsOfUseDialog";
        dialog.setAttribute("role", "dialog");
        dialog.setAttribute("aria-modal", "true");
        dialog.setAttribute("aria-labelledby", "termsOfUseTitle");

        var closeButton = document.createElement("div");
        closeButton.id = "termsOfUseCloseButton";
        closeButton.title = Utilitary.messageResource.buttonCloseTerms;
        this.closeButton = closeButton;

        var title = document.createElement("div");
        title.id = "termsOfUseTitle";
        title.textContent = Utilitary.messageResource.termsOfUseTitle;

        var text = document.createElement("div");
        text.id = "termsOfUseText";
        for (var i = 0; i < Utilitary.messageResource.termsOfUseText.length; i++) {
            text.appendChild(this.paragraph(Utilitary.messageResource.termsOfUseText[i]));
        }

        var buttonsContainer = document.createElement("div");
        buttonsContainer.id = "termsOfUseButtons";

        if (asking) {
            var declineButton = document.createElement("button");
            declineButton.type = "button";
            declineButton.id = "termsOfUseDecline";
            declineButton.className = "termsOfUseButton";
            declineButton.textContent = Utilitary.messageResource.buttonDeclineTerms;
            this.declineButton = declineButton;

            var acceptButton = document.createElement("button");
            acceptButton.type = "button";
            acceptButton.id = "termsOfUseAccept";
            acceptButton.className = "termsOfUseButton termsOfUseAccept";
            acceptButton.textContent = Utilitary.messageResource.buttonAcceptTerms;
            this.acceptButton = acceptButton;

            buttonsContainer.appendChild(declineButton);
            buttonsContainer.appendChild(acceptButton);
            this.focusButton = declineButton;
        } else {
            var readCloseButton = document.createElement("button");
            readCloseButton.type = "button";
            readCloseButton.id = "termsOfUseReadClose";
            readCloseButton.className = "termsOfUseButton";
            readCloseButton.textContent = Utilitary.messageResource.buttonCloseTerms;
            this.readCloseButton = readCloseButton;

            buttonsContainer.appendChild(readCloseButton);
            this.focusButton = readCloseButton;
        }

        dialog.appendChild(closeButton);
        dialog.appendChild(title);
        dialog.appendChild(text);
        dialog.appendChild(buttonsContainer);
        overlay.appendChild(dialog);

        return overlay;
    }

    //--- A paragraph of the terms: the parts between ** are in bold.
    paragraph(source: string): HTMLParagraphElement {
        var p = document.createElement("p");
        var parts = source.split("**");
        for (var i = 0; i < parts.length; i++) {
            if (i % 2 == 1) {
                var strong = document.createElement("strong");
                strong.textContent = parts[i];
                p.appendChild(strong);
            } else if (parts[i] != "") {
                p.appendChild(document.createTextNode(parts[i]));
            }
        }
        return p;
    }
}
