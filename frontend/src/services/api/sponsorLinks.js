import { request } from './core';

export const createSponsorLink = (data) => {
    return request('/sponsor-links', {
        method: 'POST',
        body: data,
    });
};

export const getEventSponsorLinks = (eventId) => {
    return request(`/sponsor-links/event/${eventId}`, {
        method: 'GET',
    });
};

export const getSponsorLinkByToken = (token, sessionId) => {
    const query = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : '';
    return request(`/sponsor-links/${token}${query}`, {
        method: 'GET',
    });
};

export const createSponsorLinkCheckout = (token) => {
    return request(`/sponsor-links/${token}/checkout`, {
        method: 'POST',
    });
};

export const scanSponsorOffer = (offerCode, visitorId) => {
    return request(`/sponsor-links/offer/${offerCode}/scan`, {
        method: 'POST',
        body: { visitorId },
    });
};

export const redeemSponsorOffer = (offerCode, shopPin) => {
    return request(`/sponsor-links/offer/${offerCode}/redeem`, {
        method: 'POST',
        body: { shopPin },
    });
};

export const checkInEvent = (eventId, visitorId) => {
    return request(`/events/${eventId}/checkin`, {
        method: 'POST',
        body: { visitorId },
    });
};

export const updateDeliverableProof = (eventId, index, formData) => {
    return request(`/events/${eventId}/deliverables/${index}`, {
        method: 'PUT',
        body: formData,
    });
};
