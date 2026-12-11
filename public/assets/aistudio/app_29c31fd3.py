
import streamlit as st
import pandas as pd

st.title("🚗 Smart Ride AI Assistant")
st.write("Ask questions about your ride-hailing data.")

df = pd.read_csv("rides.csv")

if "messages" not in st.session_state:
    st.session_state.messages = []

for msg in st.session_state.messages:
    with st.chat_message(msg["role"]):
        st.write(msg["content"])

question = st.chat_input("Ask about rides, revenue, or ratings...")

if question:
    st.session_state.messages.append(
        {"role": "user", "content": question}
    )

    q = question.lower()

    if "customer rating" in q:
        answer = "Customer rating average: " + str(
            round(df["Customer_Rating"].mean(), 2)
        ) if "Customer_Rating" in df.columns else "Customer rating column not found."

    elif "driver rating" in q:
        answer = "Driver rating average: " + str(
            round(df["Driver_Rating"].mean(), 2)
        ) if "Driver_Rating" in df.columns else "Driver rating column not found."

    elif "revenue" in q:
        answer = "Total revenue: " + str(
            round(df["Revenue"].sum(), 2)
        ) if "Revenue" in df.columns else "Revenue column not found."

    elif "rides" in q:
        answer = f"Total records in the dataset: {len(df)}"

    else:
        answer = (
            "Try asking about total rides, revenue, "
            "customer rating, or driver rating."
        )

    st.session_state.messages.append(
        {"role": "assistant", "content": answer}
    )

    with st.chat_message("user"):
        st.write(question)

    with st.chat_message("assistant"):
        st.write(answer)
